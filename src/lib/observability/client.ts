// src/lib/observability/client.ts

"use client";

import { EventName, ErrorCategory, ProcessingMode } from "./types";

interface QueuedEvent {
  type: "event" | "tool_start" | "tool_complete" | "tool_fail" | "error";
  payload: Record<string, unknown>;
  timestamp: string;
}

class ClientTelemetryQueue {
  private queue: QueuedEvent[] = [];
  private flushTimer: NodeJS.Timeout | null = null;
  private readonly FLUSH_INTERVAL_MS = 4000;
  private readonly MAX_BATCH_SIZE = 25;
  private sessionId: string = "";

  constructor() {
    if (typeof window !== "undefined") {
      this.sessionId = this.getOrCreateSessionId();
      window.addEventListener("beforeunload", () => this.flush(true));
      window.addEventListener("pagehide", () => this.flush(true));
    }
  }

  private getOrCreateSessionId(): string {
    const KEY = "utool_anon_session_id";
    let sid = localStorage.getItem(KEY);
    if (!sid) {
      sid = `ses_${Math.random().toString(36).substring(2, 10)}${Date.now().toString(36)}`;
      localStorage.setItem(KEY, sid);
      // Also track session started
      this.trackEvent("session_started");
    }
    return sid;
  }

  public trackEvent(
    eventName: EventName,
    metadata?: Record<string, unknown>,
    toolId?: string
  ) {
    this.enqueue({
      type: "event",
      payload: {
        eventName,
        sessionId: this.sessionId,
        toolId,
        metadata,
      },
      timestamp: new Date().toISOString(),
    });
  }

  public startToolExecution(params: {
    toolId: string;
    toolCategory?: string;
    mode?: ProcessingMode;
    inputSizeBytes?: number;
    metadata?: Record<string, unknown>;
  }): string {
    const executionId = `exec_cli_${Math.random().toString(36).substring(2, 12)}_${Date.now()}`;
    const correlationId = `corr_${Math.random().toString(36).substring(2, 12)}`;

    this.enqueue({
      type: "tool_start",
      payload: {
        executionId,
        correlationId,
        toolId: params.toolId,
        toolCategory: params.toolCategory || "General",
        mode: params.mode || "browser-local",
        sessionId: this.sessionId,
        inputSizeBytes: params.inputSizeBytes,
        metadata: params.metadata,
      },
      timestamp: new Date().toISOString(),
    });

    return executionId;
  }

  public completeToolExecution(params: {
    executionId: string;
    toolId: string;
    durationMs: number;
    outputSizeBytes?: number;
    metadata?: Record<string, unknown>;
  }) {
    this.enqueue({
      type: "tool_complete",
      payload: {
        executionId: params.executionId,
        toolId: params.toolId,
        durationMs: params.durationMs,
        outputSizeBytes: params.outputSizeBytes,
        metadata: params.metadata,
      },
      timestamp: new Date().toISOString(),
    });
  }

  public failToolExecution(params: {
    executionId: string;
    toolId: string;
    errorCode: ErrorCategory | string;
    errorMessage: string;
    durationMs?: number;
    retryCount?: number;
  }) {
    this.enqueue({
      type: "tool_fail",
      payload: {
        executionId: params.executionId,
        toolId: params.toolId,
        errorCode: params.errorCode,
        errorMessage: params.errorMessage,
        durationMs: params.durationMs,
        retryCount: params.retryCount,
      },
      timestamp: new Date().toISOString(),
    });
  }

  public reportError(params: {
    category: ErrorCategory;
    message: string;
    toolId?: string;
    safeDetails?: Record<string, unknown>;
  }) {
    this.enqueue({
      type: "error",
      payload: {
        category: params.category,
        message: params.message,
        toolId: params.toolId,
        sessionId: this.sessionId,
        safeDetails: params.safeDetails,
      },
      timestamp: new Date().toISOString(),
    });
  }

  private enqueue(item: QueuedEvent) {
    this.queue.push(item);
    if (this.queue.length >= this.MAX_BATCH_SIZE) {
      this.flush(false);
    } else if (!this.flushTimer) {
      this.flushTimer = setTimeout(() => this.flush(false), this.FLUSH_INTERVAL_MS);
    }
  }

  private flush(isUnloading = false) {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    if (this.queue.length === 0) return;

    const itemsToSend = [...this.queue];
    this.queue = [];

    const payload = JSON.stringify({ items: itemsToSend });

    if (isUnloading && typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/telemetry", blob);
    } else if (typeof fetch !== "undefined") {
      fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch((err) => {
        // Silent recovery: Telemetry failures never affect user UI
        console.warn("[Telemetry] Batch flush failed", err);
      });
    }
  }
}

export const clientTelemetry = new ClientTelemetryQueue();
