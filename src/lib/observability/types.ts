// src/lib/observability/types.ts

export type ErrorCategory =
  | "VALIDATION_ERROR"
  | "AUTHENTICATION_ERROR"
  | "AUTHORIZATION_ERROR"
  | "RATE_LIMITED"
  | "UPLOAD_FAILED"
  | "PROCESSING_FAILED"
  | "DEPENDENCY_ERROR"
  | "TIMEOUT"
  | "QUOTA_EXCEEDED"
  | "DATABASE_ERROR"
  | "INTERNAL_ERROR";

export type ToolExecutionState =
  | "started"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "timed_out";

export type ProcessingMode = "browser-local" | "server-side" | "hybrid";

export type EventName =
  | "session_started"
  | "user_signed_up"
  | "user_signed_in"
  | "user_signed_out"
  | "tool_opened"
  | "tool_operation_started"
  | "tool_operation_completed"
  | "tool_operation_failed"
  | "review_viewed"
  | "review_submitted"
  | "feedback_submitted"
  | "pro_upgraded"
  | "app_error_encountered";

export interface RequestContext {
  correlationId: string;
  requestId: string;
  userId?: string | null;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
  path?: string;
  timestamp: string;
}

export interface TelemetryEvent {
  id: string;
  eventName: EventName;
  timestamp: string; // ISO string
  userId?: string | null;
  sessionId?: string;
  toolId?: string;
  category?: string;
  metadata?: Record<string, unknown>;
}

export interface ToolExecutionRecord {
  executionId: string;
  correlationId: string;
  toolId: string;
  toolCategory: string;
  userId?: string | null;
  sessionId?: string;
  mode: ProcessingMode;
  status: ToolExecutionState;
  startTime: string; // ISO string
  completionTime?: string; // ISO string
  durationMs?: number;
  inputSizeBytes?: number;
  outputSizeBytes?: number;
  errorCode?: ErrorCategory | string;
  errorMessage?: string;
  retryCount?: number;
  dependency?: string;
  quotaCreditsUsed?: number;
  metadata?: Record<string, unknown>;
}

export interface ApiRequestLog {
  requestId: string;
  correlationId: string;
  route: string;
  method: string;
  startTime: string;
  durationMs: number;
  statusCode: number;
  success: boolean;
  errorCode?: ErrorCategory | string;
  userId?: string | null;
  toolId?: string;
  environment: string;
}

export interface ApplicationErrorRecord {
  id: string;
  correlationId: string;
  code: ErrorCategory;
  message: string;
  safeUserMessage: string;
  route?: string;
  toolId?: string;
  userId?: string | null;
  stackTrace?: string;
  diagnosticDetails?: Record<string, unknown>;
  timestamp: string;
  status: "open" | "investigating" | "resolved";
}

export interface DailyMetricsSummary {
  date: string; // YYYY-MM-DD
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  successRate: number;
  totalDurationMs: number;
  averageDurationMs: number;
  apiRequestsTotal: number;
  errorsTotal: number;
  activeUsers: number;
  toolExecutionCounts: Record<string, number>;
  toolFailureCounts: Record<string, number>;
  errorCategoryCounts: Record<string, number>;
  updatedAt: string;
}
