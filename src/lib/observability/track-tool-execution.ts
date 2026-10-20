// src/lib/observability/track-tool-execution.ts

import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import {
  ToolExecutionRecord,
  ToolExecutionState,
  ProcessingMode,
  ErrorCategory,
} from "./types";
import { logger } from "./logger";
import { generateExecutionId } from "./request-context";

export interface StartExecutionParams {
  toolId: string;
  toolCategory?: string;
  mode: ProcessingMode;
  userId?: string | null;
  sessionId?: string;
  correlationId: string;
  inputSizeBytes?: number;
  dependency?: string;
  metadata?: Record<string, unknown>;
}

export interface CompleteExecutionParams {
  executionId: string;
  durationMs?: number;
  outputSizeBytes?: number;
  quotaCreditsUsed?: number;
  metadata?: Record<string, unknown>;
}

export interface FailExecutionParams {
  executionId: string;
  errorCode: ErrorCategory | string;
  errorMessage: string;
  durationMs?: number;
  retryCount?: number;
  metadata?: Record<string, unknown>;
}

/**
 * Updates daily rollup document atomically using FieldValue.increment
 */
async function updateDailyRollup(
  toolId: string,
  status: "succeeded" | "failed",
  durationMs: number = 0,
  errorCode?: string
) {
  if (!adminDb) return;
  const today = new Date().toISOString().split("T")[0];
  const rollupRef = adminDb.collection("daily_metrics").doc(today);

  const updates: Record<string, unknown> = {
    date: today,
    totalExecutions: FieldValue.increment(1),
    updatedAt: new Date().toISOString(),
  };

  if (status === "succeeded") {
    updates.successfulExecutions = FieldValue.increment(1);
    updates.totalDurationMs = FieldValue.increment(Math.max(0, durationMs));
  } else {
    updates.failedExecutions = FieldValue.increment(1);
    if (errorCode) {
      updates[`errorCategoryCounts.${errorCode}`] = FieldValue.increment(1);
    }
  }

  // Increment specific tool counter
  updates[`toolExecutionCounts.${toolId}`] = FieldValue.increment(1);
  if (status === "failed") {
    updates[`toolFailureCounts.${toolId}`] = FieldValue.increment(1);
  }

  try {
    await rollupRef.set(updates, { merge: true });
  } catch (err) {
    logger.warn("Failed to update daily rollup metrics", {
      context: "updateDailyRollup",
      error: err,
    });
  }
}

/**
 * Initializes a new tool execution record in state 'started'
 */
export async function startToolExecution(params: StartExecutionParams): Promise<string> {
  const executionId = generateExecutionId();
  const now = new Date().toISOString();

  const record: ToolExecutionRecord = {
    executionId,
    correlationId: params.correlationId,
    toolId: params.toolId,
    toolCategory: params.toolCategory || "General",
    userId: params.userId || null,
    sessionId: params.sessionId,
    mode: params.mode,
    status: "started",
    startTime: now,
    inputSizeBytes: params.inputSizeBytes,
    dependency: params.dependency,
    metadata: params.metadata || {},
  };

  try {
    if (adminDb) {
      await adminDb.collection("tool_executions").doc(executionId).set({
        ...record,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    logger.debug(`Tool execution started: ${params.toolId} (${executionId})`, {
      context: "startToolExecution",
      correlationId: params.correlationId,
      userId: params.userId,
    });
  } catch (err) {
    logger.error("Failed to persist startToolExecution", {
      context: "startToolExecution",
      correlationId: params.correlationId,
      error: err,
    });
  }

  return executionId;
}

/**
 * Marks a tool execution as succeeded (idempotent terminal update)
 */
export async function completeToolExecution(
  params: CompleteExecutionParams,
  toolIdForRollup?: string
): Promise<void> {
  const now = new Date().toISOString();

  try {
    if (!adminDb) return;
    const docRef = adminDb.collection("tool_executions").doc(params.executionId);
    const existing = await docRef.get();

    if (!existing.exists) {
      logger.warn(`Execution record not found on complete: ${params.executionId}`, {
        context: "completeToolExecution",
      });
      return;
    }

    const data = existing.data() as ToolExecutionRecord;
    // Prevent duplicate updates if already in a terminal state
    if (data.status === "succeeded" || data.status === "failed") {
      logger.debug(`Execution ${params.executionId} already in terminal state: ${data.status}`);
      return;
    }

    const durationMs =
      params.durationMs ??
      (data.startTime ? Math.max(0, Date.now() - new Date(data.startTime).getTime()) : 0);

    await docRef.update({
      status: "succeeded" as ToolExecutionState,
      completionTime: now,
      durationMs,
      outputSizeBytes: params.outputSizeBytes ?? null,
      quotaCreditsUsed: params.quotaCreditsUsed ?? 1,
      metadata: { ...(data.metadata || {}), ...(params.metadata || {}) },
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Update daily aggregate rollup
    const targetToolId = data.toolId || toolIdForRollup || "unknown";
    await updateDailyRollup(targetToolId, "succeeded", durationMs);

    logger.info(`Tool execution completed: ${targetToolId} in ${durationMs}ms`, {
      context: "completeToolExecution",
      correlationId: data.correlationId,
      userId: data.userId,
    });
  } catch (err) {
    logger.error("Failed to completeToolExecution", {
      context: "completeToolExecution",
      error: err,
    });
  }
}

/**
 * Marks a tool execution as failed (idempotent terminal update)
 */
export async function failToolExecution(
  params: FailExecutionParams,
  toolIdForRollup?: string
): Promise<void> {
  const now = new Date().toISOString();

  try {
    if (!adminDb) return;
    const docRef = adminDb.collection("tool_executions").doc(params.executionId);
    const existing = await docRef.get();

    let correlationId = "";
    let userId: string | null = null;
    let targetToolId = toolIdForRollup || "unknown";
    let durationMs = params.durationMs || 0;

    if (existing.exists) {
      const data = existing.data() as ToolExecutionRecord;
      if (data.status === "succeeded" || data.status === "failed") {
        logger.debug(`Execution ${params.executionId} already in terminal state: ${data.status}`);
        return;
      }
      correlationId = data.correlationId;
      userId = data.userId || null;
      targetToolId = data.toolId || targetToolId;
      if (!durationMs && data.startTime) {
        durationMs = Math.max(0, Date.now() - new Date(data.startTime).getTime());
      }

      await docRef.update({
        status: "failed" as ToolExecutionState,
        completionTime: now,
        durationMs,
        errorCode: params.errorCode,
        errorMessage: params.errorMessage.substring(0, 500),
        retryCount: params.retryCount ?? 0,
        metadata: { ...(data.metadata || {}), ...(params.metadata || {}) },
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    // Update daily aggregate rollup
    await updateDailyRollup(targetToolId, "failed", durationMs, String(params.errorCode));

    logger.warn(`Tool execution failed: ${targetToolId} (${params.errorCode})`, {
      context: "failToolExecution",
      correlationId,
      userId,
      data: { error: params.errorMessage },
    });
  } catch (err) {
    logger.error("Failed to failToolExecution", {
      context: "failToolExecution",
      error: err,
    });
  }
}
