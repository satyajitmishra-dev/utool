// src/lib/observability/request-context.ts

import { NextRequest } from "next/server";
import { headers } from "next/headers";
import { RequestContext } from "./types";
import { v4 as uuidv4 } from "uuid";

export function generateCorrelationId(): string {
  return `corr_${uuidv4().replace(/-/g, "").substring(0, 16)}`;
}

export function generateRequestId(): string {
  return `req_${uuidv4().replace(/-/g, "").substring(0, 16)}`;
}

export function generateExecutionId(): string {
  return `exec_${uuidv4().replace(/-/g, "").substring(0, 16)}`;
}

/**
 * Anonymizes an IP address for privacy compliance (GDPR/CCPA)
 * Example: 192.168.1.100 -> 192.168.1.0, 2001:db8::1 -> 2001:db8::
 */
export function anonymizeIp(ip: string): string {
  if (!ip || ip === "unknown") return "unknown";
  if (ip.includes(".")) {
    const parts = ip.split(".");
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
    }
  } else if (ip.includes(":")) {
    const parts = ip.split(":");
    return parts.slice(0, 3).join(":") + "::";
  }
  return "masked";
}

/**
 * Extracts request context from NextRequest in API routes
 */
export function getRequestContextFromReq(req: NextRequest, userId?: string | null): RequestContext {
  const correlationId =
    req.headers.get("x-correlation-id") ||
    req.headers.get("x-request-id") ||
    generateCorrelationId();
  
  const requestId = generateRequestId();
  const rawIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const userAgent = req.headers.get("user-agent") || "unknown";
  const sessionId = req.cookies.get("utool_session_id")?.value || req.headers.get("x-session-id") || undefined;

  return {
    correlationId,
    requestId,
    userId: userId || null,
    sessionId,
    ipAddress: anonymizeIp(rawIp),
    userAgent: userAgent.substring(0, 200), // bounded length
    path: req.nextUrl.pathname,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Extracts request context from server components or actions using next/headers
 */
export async function getRequestContextServer(userId?: string | null): Promise<RequestContext> {
  const headerList = await headers();
  const correlationId =
    headerList.get("x-correlation-id") ||
    headerList.get("x-request-id") ||
    generateCorrelationId();

  const requestId = generateRequestId();
  const rawIp = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const userAgent = headerList.get("user-agent") || "unknown";

  return {
    correlationId,
    requestId,
    userId: userId || null,
    ipAddress: anonymizeIp(rawIp),
    userAgent: userAgent.substring(0, 200),
    timestamp: new Date().toISOString(),
  };
}
