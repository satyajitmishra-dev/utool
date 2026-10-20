// src/lib/observability/track-error.ts

import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { ErrorCategory, ApplicationErrorRecord } from "./types";
import { logger } from "./logger";
import { v4 as uuidv4 } from "uuid";
import { ZodError } from "zod";

export interface LogErrorOptions {
  category: ErrorCategory;
  error: unknown;
  correlationId: string;
  userMessage?: string;
  route?: string;
  toolId?: string;
  userId?: string | null;
  diagnosticDetails?: Record<string, unknown>;
}

export interface SafeErrorResponse {
  success: false;
  error: {
    code: ErrorCategory;
    message: string;
    correlationId: string;
    details?: Record<string, unknown>;
  };
}

/**
 * Classifies an unknown error into a stable ErrorCategory and recommended HTTP status
 */
export function classifyError(error: unknown): { category: ErrorCategory; httpStatus: number } {
  if (error instanceof ZodError) {
    return { category: "VALIDATION_ERROR", httpStatus: 400 };
  }

  const errStr = error instanceof Error ? error.message : String(error);
  const errLower = errStr.toLowerCase();
  const errCode = (error as { code?: unknown } | null | undefined)?.code;

  if (errCode === "auth/id-token-expired" || errCode === "auth/invalid-session-cookie" || errLower.includes("unauthorized")) {
    return { category: "AUTHENTICATION_ERROR", httpStatus: 401 };
  }
  if (errCode === "permission-denied" || errLower.includes("permission denied") || errLower.includes("forbidden")) {
    return { category: "AUTHORIZATION_ERROR", httpStatus: 403 };
  }
  if (errLower.includes("rate limit") || errLower.includes("too many requests")) {
    return { category: "RATE_LIMITED", httpStatus: 429 };
  }
  if (errLower.includes("quota exceeded") || errCode === 8 || errLower.includes("insufficient credits")) {
    return { category: "QUOTA_EXCEEDED", httpStatus: 402 };
  }
  if (errLower.includes("timeout") || errLower.includes("timed out") || errLower.includes("aborterror")) {
    return { category: "TIMEOUT", httpStatus: 504 };
  }
  if (errLower.includes("upload failed") || errLower.includes("s3") || errLower.includes("r2")) {
    return { category: "UPLOAD_FAILED", httpStatus: 502 };
  }
  if (errLower.includes("firestore") || errLower.includes("database") || errLower.includes("index")) {
    return { category: "DATABASE_ERROR", httpStatus: 500 };
  }
  if (errLower.includes("converter") || errLower.includes("processing failed")) {
    return { category: "PROCESSING_FAILED", httpStatus: 500 };
  }

  return { category: "INTERNAL_ERROR", httpStatus: 500 };
}

/**
 * Logs an application error securely into the admin store without exposing sensitive data to clients
 */
export async function trackError(options: LogErrorOptions): Promise<string> {
  const errorId = `err_${uuidv4().replace(/-/g, "").substring(0, 16)}`;
  const now = new Date().toISOString();

  let message = "Unknown error occurred";
  let stackTrace: string | undefined = undefined;

  if (options.error instanceof Error) {
    message = options.error.message;
    stackTrace = options.error.stack;
  } else if (typeof options.error === "string") {
    message = options.error;
  }

  const safeUserMessage = options.userMessage || getDefaultUserMessage(options.category);

  const errorRecord: ApplicationErrorRecord = {
    id: errorId,
    correlationId: options.correlationId,
    code: options.category,
    message,
    safeUserMessage,
    route: options.route,
    toolId: options.toolId,
    userId: options.userId || null,
    stackTrace: stackTrace?.substring(0, 2000), // bounded stack trace
    diagnosticDetails: options.diagnosticDetails || {},
    timestamp: now,
    status: "open",
  };

  try {
    if (adminDb) {
      await adminDb.collection("application_errors").doc(errorId).set({
        ...errorRecord,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    logger.error(`Application Error [${options.category}]: ${message}`, {
      context: "trackError",
      correlationId: options.correlationId,
      userId: options.userId,
      data: { route: options.route, toolId: options.toolId, safeUserMessage },
      error: options.error,
    });
  } catch (logErr) {
    // Avoid recursive logging loops if error recording itself fails
    console.error("[Observability] Fallback error log failure:", logErr);
  }

  return errorId;
}

/**
 * Returns a standardized, safe JSON error response for Next.js API routes
 */
export function createSafeErrorResponse(
  error: unknown,
  options: {
    category?: ErrorCategory;
    correlationId: string;
    userMessage?: string;
    route?: string;
    toolId?: string;
    userId?: string | null;
    httpStatus?: number;
    safeDetails?: Record<string, unknown>;
  }
): NextResponse<SafeErrorResponse> {
  const classification = classifyError(error);
  const category = options.category || classification.category;
  const status = options.httpStatus || classification.httpStatus;
  const userMessage = options.userMessage || getDefaultUserMessage(category);

  // Non-blocking background error recording
  trackError({
    category,
    error,
    correlationId: options.correlationId,
    userMessage,
    route: options.route,
    toolId: options.toolId,
    userId: options.userId,
    diagnosticDetails: options.safeDetails,
  }).catch((e) => console.error("[trackError async failure]", e));

  return NextResponse.json(
    {
      success: false,
      error: {
        code: category,
        message: userMessage,
        correlationId: options.correlationId,
        details: options.safeDetails,
      },
    },
    {
      status,
      headers: {
        "x-correlation-id": options.correlationId,
      },
    }
  );
}

function getDefaultUserMessage(category: ErrorCategory): string {
  switch (category) {
    case "VALIDATION_ERROR":
      return "The provided inputs are invalid. Please check your data and try again.";
    case "AUTHENTICATION_ERROR":
      return "Your session has expired or is invalid. Please sign in again.";
    case "AUTHORIZATION_ERROR":
      return "You do not have permission to perform this action.";
    case "RATE_LIMITED":
      return "Too many requests. Please wait a moment before trying again.";
    case "UPLOAD_FAILED":
      return "File upload failed. Please verify your connection and try again.";
    case "PROCESSING_FAILED":
      return "Unable to process the requested file. Please check file formatting.";
    case "DEPENDENCY_ERROR":
      return "A service dependency temporarily failed. Please try again shortly.";
    case "TIMEOUT":
      return "The operation timed out. Please try with a smaller file or payload.";
    case "QUOTA_EXCEEDED":
      return "You have reached your daily credit quota. Upgrade to Pro for unlimited access.";
    case "DATABASE_ERROR":
      return "A database operation failed. Our team has been notified.";
    case "INTERNAL_ERROR":
    default:
      return "An unexpected error occurred. Please try again later.";
  }
}
