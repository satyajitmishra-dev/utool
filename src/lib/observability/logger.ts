// src/lib/observability/logger.ts

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogPayload {
  message: string;
  correlationId?: string;
  context?: string;
  userId?: string | null;
  data?: Record<string, unknown>;
  error?: unknown;
}

const SENSITIVE_KEYS = new Set([
  "password",
  "token",
  "authtoken",
  "accesstoken",
  "refreshtoken",
  "idtoken",
  "secret",
  "apikey",
  "privatekey",
  "creditcard",
  "cardnumber",
  "cvv",
  "authorization",
  "cookie",
  "body",
  "rawcontent",
  "filebuffer",
]);

function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (SENSITIVE_KEYS.has(lower)) return true;
  if (lower.includes("password") || lower.includes("token") || lower.includes("secret") || lower.includes("apikey") || lower.includes("creditcard")) {
    return true;
  }
  return false;
}

/**
 * Recursively redacts sensitive fields from logged data
 */
export function sanitizeLogData(data: unknown, depth = 0): unknown {
  if (depth > 4) return "[Truncated: Max Depth]";
  if (!data || typeof data !== "object") return data;

  if (Array.isArray(data)) {
    return data.slice(0, 20).map((item) => sanitizeLogData(item, depth + 1));
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(data as Record<string, unknown>)) {
    if (isSensitiveKey(key)) {
      sanitized[key] = "[REDACTED]";
    } else if (typeof val === "object" && val !== null) {
      sanitized[key] = sanitizeLogData(val, depth + 1);
    } else {
      sanitized[key] = val;
    }
  }
  return sanitized;
}

function formatLog(level: LogLevel, payload: LogPayload): string {
  const timestamp = new Date().toISOString();
  const logObj: Record<string, unknown> = {
    timestamp,
    level,
    message: payload.message,
    correlationId: payload.correlationId,
    context: payload.context,
    userId: payload.userId,
  };

  if (payload.data) {
    logObj.data = sanitizeLogData(payload.data);
  }

  if (payload.error) {
    if (payload.error instanceof Error) {
      logObj.error = {
        name: payload.error.name,
        message: payload.error.message,
        stack: process.env.NODE_ENV === "development" ? payload.error.stack : undefined,
      };
    } else {
      logObj.error = String(payload.error);
    }
  }

  return JSON.stringify(logObj);
}

export const logger = {
  debug(message: string, meta?: Omit<LogPayload, "message">) {
    if (process.env.NODE_ENV === "development") {
      console.debug(formatLog("debug", { message, ...meta }));
    }
  },

  info(message: string, meta?: Omit<LogPayload, "message">) {
    console.info(formatLog("info", { message, ...meta }));
  },

  warn(message: string, meta?: Omit<LogPayload, "message">) {
    console.warn(formatLog("warn", { message, ...meta }));
  },

  error(message: string, meta?: Omit<LogPayload, "message">) {
    console.error(formatLog("error", { message, ...meta }));
  },
};
