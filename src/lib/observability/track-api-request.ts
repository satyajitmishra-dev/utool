// src/lib/observability/track-api-request.ts

import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { ApiRequestLog, ErrorCategory } from "./types";
import { logger } from "./logger";

export interface TrackApiRequestParams {
  requestId: string;
  correlationId: string;
  route: string;
  method: string;
  startTime: number; // Date.now() timestamp
  statusCode: number;
  userId?: string | null;
  toolId?: string;
  errorCode?: ErrorCategory | string;
}

/**
 * Tracks API requests with intelligent sampling to control Firestore write costs.
 * 100% of 4xx and 5xx errors are persisted.
 * 2xx responses are sampled (e.g. 5%) or recorded in daily counters to prevent Firestore bill explosion.
 */
export async function trackApiRequest(params: TrackApiRequestParams): Promise<void> {
  const durationMs = Math.max(0, Date.now() - params.startTime);
  const success = params.statusCode >= 200 && params.statusCode < 400;
  const isError = params.statusCode >= 400;

  // Sampling: 100% of errors, 5% of successes
  const shouldPersistIndividualLog = isError || Math.random() < 0.05;

  const logRecord: ApiRequestLog = {
    requestId: params.requestId,
    correlationId: params.correlationId,
    route: params.route,
    method: params.method,
    startTime: new Date(params.startTime).toISOString(),
    durationMs,
    statusCode: params.statusCode,
    success,
    errorCode: params.errorCode,
    userId: params.userId || null,
    toolId: params.toolId,
    environment: process.env.NODE_ENV || "production",
  };

  try {
    if (adminDb && shouldPersistIndividualLog) {
      await adminDb.collection("api_request_logs").doc(params.requestId).set({
        ...logRecord,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    // Atomic increment of daily API volume
    if (adminDb) {
      const today = new Date().toISOString().split("T")[0];
      const rollupRef = adminDb.collection("daily_metrics").doc(today);
      await rollupRef.set(
        {
          apiRequestsTotal: FieldValue.increment(1),
          ...(isError ? { errorsTotal: FieldValue.increment(1) } : {}),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }

    if (isError) {
      logger.warn(`API ${params.method} ${params.route} failed: ${params.statusCode}`, {
        context: "trackApiRequest",
        correlationId: params.correlationId,
        userId: params.userId,
        data: { statusCode: params.statusCode, durationMs, errorCode: params.errorCode },
      });
    } else {
      logger.debug(`API ${params.method} ${params.route} completed in ${durationMs}ms`, {
        context: "trackApiRequest",
        correlationId: params.correlationId,
      });
    }
  } catch (err) {
    logger.error("Failed to persist trackApiRequest", {
      context: "trackApiRequest",
      correlationId: params.correlationId,
      error: err,
    });
  }
}
