// src/app/api/telemetry/route.ts

import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth-server";
import { trackEvent } from "@/lib/observability/track-event";
import {
  startToolExecution,
  completeToolExecution,
  failToolExecution,
} from "@/lib/observability/track-tool-execution";
import { trackError } from "@/lib/observability/track-error";
import { EventName, ErrorCategory, ProcessingMode } from "@/lib/observability/types";
import { generateCorrelationId } from "@/lib/observability/request-context";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser();
    const body = await req.json();
    const items = body?.items;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: true, count: 0 });
    }

    // Process max 50 items per batch to prevent abuse
    const batch = items.slice(0, 50);

    for (const item of batch) {
      const type = item.type;
      const p = item.payload || {};

      if (type === "event" && p.eventName) {
        await trackEvent({
          eventName: p.eventName as EventName,
          userId: user?.uid || null,
          sessionId: (p.sessionId as string) || undefined,
          toolId: (p.toolId as string) || undefined,
          metadata: (p.metadata as Record<string, unknown>) || undefined,
        });
      } else if (type === "tool_start" && p.toolId) {
        await startToolExecution({
          toolId: p.toolId as string,
          toolCategory: (p.toolCategory as string) || "General",
          mode: (p.mode as ProcessingMode) || "browser-local",
          userId: user?.uid || null,
          sessionId: (p.sessionId as string) || undefined,
          correlationId: (p.correlationId as string) || generateCorrelationId(),
          inputSizeBytes: typeof p.inputSizeBytes === "number" ? p.inputSizeBytes : undefined,
          metadata: (p.metadata as Record<string, unknown>) || undefined,
        });
      } else if (type === "tool_complete" && p.executionId) {
        await completeToolExecution(
          {
            executionId: p.executionId as string,
            durationMs: typeof p.durationMs === "number" ? p.durationMs : 0,
            outputSizeBytes: typeof p.outputSizeBytes === "number" ? p.outputSizeBytes : undefined,
            metadata: (p.metadata as Record<string, unknown>) || undefined,
          },
          (p.toolId as string) || undefined
        );
      } else if (type === "tool_fail" && p.executionId) {
        await failToolExecution(
          {
            executionId: p.executionId as string,
            errorCode: (p.errorCode as ErrorCategory) || "PROCESSING_FAILED",
            errorMessage: (p.errorMessage as string) || "Tool execution failed",
            durationMs: typeof p.durationMs === "number" ? p.durationMs : 0,
            retryCount: typeof p.retryCount === "number" ? p.retryCount : 0,
          },
          (p.toolId as string) || undefined
        );
      } else if (type === "error" && p.message) {
        await trackError({
          category: (p.category as ErrorCategory) || "INTERNAL_ERROR",
          error: p.message,
          correlationId: generateCorrelationId(),
          toolId: (p.toolId as string) || undefined,
          userId: user?.uid || null,
          diagnosticDetails: (p.safeDetails as Record<string, unknown>) || undefined,
        });
      }
    }

    return NextResponse.json({ success: true, processed: batch.length });
  } catch (error) {
    // Non-fatal: Telemetry endpoint returns 200/500 without impacting clients
    return NextResponse.json({ success: false, error: "Telemetry processing error" }, { status: 500 });
  }
}
