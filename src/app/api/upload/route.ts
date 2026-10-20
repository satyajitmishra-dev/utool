// src/app/api/upload/route.ts

import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { r2Client } from "@/services/R2Service";
import { v4 as uuidv4 } from "uuid";
import { getAuthUser } from "@/lib/auth-server";
import { getRequestContextFromReq } from "@/lib/observability/request-context";
import { trackApiRequest } from "@/lib/observability/track-api-request";
import { createSafeErrorResponse } from "@/lib/observability/track-error";

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const user = await getAuthUser();
  const ctx = getRequestContextFromReq(req, user?.uid);

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      await trackApiRequest({
        requestId: ctx.requestId,
        correlationId: ctx.correlationId,
        route: "/api/upload",
        method: "POST",
        startTime,
        statusCode: 400,
        userId: user?.uid,
        errorCode: "VALIDATION_ERROR",
      });

      return createSafeErrorResponse(new Error("No file provided in form data"), {
        category: "VALIDATION_ERROR",
        correlationId: ctx.correlationId,
        userMessage: "No file was attached. Please select a file to upload.",
        httpStatus: 400,
        route: "/api/upload",
        userId: user?.uid,
      });
    }

    const bucketName = process.env.R2_BUCKET_NAME || "";
    if (!bucketName) {
      throw new Error("Cloudflare R2 bucket configuration is missing");
    }

    const buffer = new Uint8Array(await file.arrayBuffer());
    const ext = file.name.split(".").pop() || "";
    const key = `raw/${uuidv4()}-${Date.now()}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: file.type || "application/octet-stream",
    });

    await r2Client.send(command);

    await trackApiRequest({
      requestId: ctx.requestId,
      correlationId: ctx.correlationId,
      route: "/api/upload",
      method: "POST",
      startTime,
      statusCode: 200,
      userId: user?.uid,
    });

    return NextResponse.json(
      {
        success: true,
        key,
        url: `https://${bucketName}/${key}`,
      },
      {
        headers: {
          "x-correlation-id": ctx.correlationId,
          "x-request-id": ctx.requestId,
        },
      }
    );
  } catch (error: any) {
    await trackApiRequest({
      requestId: ctx.requestId,
      correlationId: ctx.correlationId,
      route: "/api/upload",
      method: "POST",
      startTime,
      statusCode: 500,
      userId: user?.uid,
      errorCode: "UPLOAD_FAILED",
    });

    return createSafeErrorResponse(error, {
      category: "UPLOAD_FAILED",
      correlationId: ctx.correlationId,
      userMessage: "Failed to upload file to storage. Please try again.",
      httpStatus: 500,
      route: "/api/upload",
      userId: user?.uid,
    });
  }
}
