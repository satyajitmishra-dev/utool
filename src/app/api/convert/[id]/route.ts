// src/app/api/convert/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { converterProviders } from "@/config/converters";
import { getToolBySlug } from "@/config/tool-registry";
import { v4 as uuidv4 } from "uuid";
import { getAuthUser } from "@/lib/auth-server";
import {
  getRequestContextFromReq,
} from "@/lib/observability/request-context";
import {
  startToolExecution,
  completeToolExecution,
  failToolExecution,
} from "@/lib/observability/track-tool-execution";
import { trackApiRequest } from "@/lib/observability/track-api-request";
import { createSafeErrorResponse } from "@/lib/observability/track-error";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const startTime = Date.now();
  const user = await getAuthUser();
  const ctx = getRequestContextFromReq(req, user?.uid);
  const { id } = await params;
  let executionId = "";

  try {
    const body = await req.json();
    const { fileKey, originalName, options, rawContent } = body;

    if (!fileKey && rawContent === undefined) {
      await trackApiRequest({
        requestId: ctx.requestId,
        correlationId: ctx.correlationId,
        route: `/api/convert/${id}`,
        method: "POST",
        startTime,
        statusCode: 400,
        userId: user?.uid,
        toolId: id,
        errorCode: "VALIDATION_ERROR",
      });

      return createSafeErrorResponse(new Error("Missing required fileKey or rawContent"), {
        category: "VALIDATION_ERROR",
        correlationId: ctx.correlationId,
        userMessage: "Missing required file or content for conversion.",
        httpStatus: 400,
        route: `/api/convert/${id}`,
        toolId: id,
        userId: user?.uid,
      });
    }

    const config = getToolBySlug(id);
    if (!config || !config.isConverter) {
      await trackApiRequest({
        requestId: ctx.requestId,
        correlationId: ctx.correlationId,
        route: `/api/convert/${id}`,
        method: "POST",
        startTime,
        statusCode: 404,
        userId: user?.uid,
        toolId: id,
        errorCode: "VALIDATION_ERROR",
      });

      return createSafeErrorResponse(new Error(`Converter not found: ${id}`), {
        category: "VALIDATION_ERROR",
        correlationId: ctx.correlationId,
        userMessage: "Requested converter utility was not found.",
        httpStatus: 404,
        route: `/api/convert/${id}`,
        toolId: id,
        userId: user?.uid,
      });
    }

    const baseId = config.parentToolSlug || id;
    const provider = converterProviders[baseId];
    if (!provider) {
      await trackApiRequest({
        requestId: ctx.requestId,
        correlationId: ctx.correlationId,
        route: `/api/convert/${id}`,
        method: "POST",
        startTime,
        statusCode: 501,
        userId: user?.uid,
        toolId: id,
        errorCode: "DEPENDENCY_ERROR",
      });

      return createSafeErrorResponse(new Error(`No provider configured for converter: ${baseId}`), {
        category: "DEPENDENCY_ERROR",
        correlationId: ctx.correlationId,
        userMessage: "This conversion service is currently undergoing maintenance. Please try again soon.",
        httpStatus: 501,
        route: `/api/convert/${id}`,
        toolId: id,
        userId: user?.uid,
      });
    }

    // Determine formats
    const ext = originalName ? originalName.split(".").pop()?.toLowerCase() : "";
    const inputFormat = `.${ext}`;
    const outputFormat = config.supportedOutputFormats?.[0] || ".txt";

    if (originalName && !config.supportedInputFormats?.includes(inputFormat)) {
      await trackApiRequest({
        requestId: ctx.requestId,
        correlationId: ctx.correlationId,
        route: `/api/convert/${id}`,
        method: "POST",
        startTime,
        statusCode: 400,
        userId: user?.uid,
        toolId: id,
        errorCode: "VALIDATION_ERROR",
      });

      return createSafeErrorResponse(new Error(`Unsupported input format: ${inputFormat}`), {
        category: "VALIDATION_ERROR",
        correlationId: ctx.correlationId,
        userMessage: `Unsupported input format: ${inputFormat}. Please provide a supported file type.`,
        httpStatus: 400,
        route: `/api/convert/${id}`,
        toolId: id,
        userId: user?.uid,
      });
    }

    // Initialize tool execution tracking
    executionId = await startToolExecution({
      toolId: id,
      toolCategory: config.category || "Converters",
      mode: "server-side",
      userId: user?.uid,
      sessionId: ctx.sessionId,
      correlationId: ctx.correlationId,
      dependency: baseId,
      metadata: { inputFormat, outputFormat },
    });

    // Execute conversion provider
    const jobId = uuidv4();
    const result = await provider.convert({
      id: jobId,
      inputFileKey: fileKey,
      rawContent,
      inputFormat,
      outputFormat,
      options,
    });

    if (!result.success) {
      await failToolExecution(
        {
          executionId,
          errorCode: "PROCESSING_FAILED",
          errorMessage: result.error || "Conversion failed",
          durationMs: Date.now() - startTime,
        },
        id
      );

      await trackApiRequest({
        requestId: ctx.requestId,
        correlationId: ctx.correlationId,
        route: `/api/convert/${id}`,
        method: "POST",
        startTime,
        statusCode: 500,
        userId: user?.uid,
        toolId: id,
        errorCode: "PROCESSING_FAILED",
      });

      return createSafeErrorResponse(new Error(result.error || "Conversion failed"), {
        category: "PROCESSING_FAILED",
        correlationId: ctx.correlationId,
        userMessage: result.error || "The conversion process encountered an unexpected issue.",
        httpStatus: 500,
        route: `/api/convert/${id}`,
        toolId: id,
        userId: user?.uid,
      });
    }

    // Complete tool execution
    const durationMs = result.timeTakenMs || Math.max(1, Date.now() - startTime);
    await completeToolExecution(
      {
        executionId,
        durationMs,
        quotaCreditsUsed: 1,
      },
      id
    );

    await trackApiRequest({
      requestId: ctx.requestId,
      correlationId: ctx.correlationId,
      route: `/api/convert/${id}`,
      method: "POST",
      startTime,
      statusCode: 200,
      userId: user?.uid,
      toolId: id,
    });

    return NextResponse.json(
      {
        success: true,
        executionId,
        downloadUrl:
          result.rawOutputContent !== undefined
            ? undefined
            : `/api/download?key=${result.outputFileKey}&format=${outputFormat.replace(".", "")}`,
        rawOutputContent: result.rawOutputContent,
        timeTakenMs: durationMs,
      },
      {
        headers: {
          "x-correlation-id": ctx.correlationId,
          "x-execution-id": executionId,
        },
      }
    );
  } catch (error: any) {
    if (executionId) {
      await failToolExecution(
        {
          executionId,
          errorCode: "INTERNAL_ERROR",
          errorMessage: error?.message || "Internal server error",
          durationMs: Date.now() - startTime,
        },
        id
      );
    }

    await trackApiRequest({
      requestId: ctx.requestId,
      correlationId: ctx.correlationId,
      route: `/api/convert/${id}`,
      method: "POST",
      startTime,
      statusCode: 500,
      userId: user?.uid,
      toolId: id,
      errorCode: "INTERNAL_ERROR",
    });

    return createSafeErrorResponse(error, {
      category: "INTERNAL_ERROR",
      correlationId: ctx.correlationId,
      userMessage: "An error occurred during conversion processing.",
      httpStatus: 500,
      route: `/api/convert/${id}`,
      toolId: id,
      userId: user?.uid,
    });
  }
}
