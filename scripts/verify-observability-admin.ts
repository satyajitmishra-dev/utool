// scripts/verify-observability-admin.ts

import {
  generateCorrelationId,
  generateRequestId,
  generateExecutionId,
  anonymizeIp,
} from "../src/lib/observability/request-context";
import { classifyError } from "../src/lib/observability/track-error";
import { sanitizeLogData } from "../src/lib/observability/logger";
import { z } from "zod";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${message}`);
    process.exit(1);
  }
  console.log(`✅ Passed: ${message}`);
}

async function runVerification() {
  console.log("=== Observability & Admin Verification Suite ===\n");

  // 1. Request Context & Correlation ID Generation
  const corrId = generateCorrelationId();
  assert(corrId.startsWith("corr_") && corrId.length > 10, "Correlation ID has corr_ prefix and length > 10");

  const reqId = generateRequestId();
  assert(reqId.startsWith("req_") && reqId.length > 10, "Request ID has req_ prefix and length > 10");

  const execId = generateExecutionId();
  assert(execId.startsWith("exec_") && execId.length > 10, "Execution ID has exec_ prefix and length > 10");

  // 2. IP Anonymization (Privacy Compliance)
  const anonIPv4 = anonymizeIp("192.168.1.105");
  assert(anonIPv4 === "192.168.1.0", "IPv4 last octet is anonymized to 0");

  const anonIPv6 = anonymizeIp("2001:0db8:85a3:0000:0000:8a2e:0370:7334");
  assert(anonIPv6 === "2001:0db8:85a3::", "IPv6 address is masked after routing prefix");

  // 3. Centralized Error Classification
  const validationErr = classifyError(new z.ZodError([]));
  assert(validationErr.category === "VALIDATION_ERROR" && validationErr.httpStatus === 400, "ZodError classified as VALIDATION_ERROR (400)");

  const authErr = classifyError(new Error("Unauthorized: token expired"));
  assert(authErr.category === "AUTHENTICATION_ERROR" && authErr.httpStatus === 401, "Token expired classified as AUTHENTICATION_ERROR (401)");

  const permErr = classifyError(new Error("Permission Denied: Admin privileges required"));
  assert(permErr.category === "AUTHORIZATION_ERROR" && permErr.httpStatus === 403, "Permission Denied classified as AUTHORIZATION_ERROR (403)");

  const rateErr = classifyError(new Error("Too Many Requests: Rate limit exceeded"));
  assert(rateErr.category === "RATE_LIMITED" && rateErr.httpStatus === 429, "Rate limit classified as RATE_LIMITED (429)");

  const timeoutErr = classifyError(new Error("Operation timed out after 30000ms"));
  assert(timeoutErr.category === "TIMEOUT" && timeoutErr.httpStatus === 504, "Timeout classified as TIMEOUT (504)");

  const uploadErr = classifyError(new Error("Upload failed to S3 bucket"));
  assert(uploadErr.category === "UPLOAD_FAILED" && uploadErr.httpStatus === 502, "Upload error classified as UPLOAD_FAILED (502)");

  const internalErr = classifyError(new Error("Unexpected crash"));
  assert(internalErr.category === "INTERNAL_ERROR" && internalErr.httpStatus === 500, "Generic error classified as INTERNAL_ERROR (500)");

  // 4. Secret & PII Redaction in Logging
  const sensitivePayload = {
    userEmail: "test@example.com",
    password: "SuperSecretPassword123!",
    authToken: "Bearer eyJhbGciOi...",
    apiKey: "AIzaSy...",
    metadata: {
      nestedToken: "secret_value",
      creditCard: "4111-2222-3333-4444",
      toolName: "PDF Merger",
    },
  };

  const sanitized = sanitizeLogData(sensitivePayload) as any;
  assert(sanitized.password === "[REDACTED]", "Password field is redacted");
  assert(sanitized.authToken === "[REDACTED]", "Auth token field is redacted");
  assert(sanitized.metadata.creditCard === "[REDACTED]", "Nested credit card is redacted");
  assert(sanitized.metadata.toolName === "PDF Merger", "Non-sensitive metadata preserved");

  console.log("\n=== All Verification Checks Passed Successfully! ===");
}

runVerification().catch((err) => {
  console.error("Test failed with exception:", err);
  process.exit(1);
});
