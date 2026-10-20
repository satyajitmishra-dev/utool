// src/app/api/support/review/route.ts

import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { trackEvent } from "@/lib/observability/track-event";
import { getRequestContextFromReq } from "@/lib/observability/request-context";
import { createSafeErrorResponse } from "@/lib/observability/track-error";
import { trackApiRequest } from "@/lib/observability/track-api-request";

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const ctx = getRequestContextFromReq(req);

  try {
    const body = await req.json();
    const { toolSlug, conversionId, rating, reviewText, recommend, name } = body;

    const authHeader = req.headers.get("authorization");
    const token = authHeader?.split("Bearer ")[1];
    let session: any = null;

    if (token) {
      try {
        session = await adminAuth.verifyIdToken(token);
      } catch (e) {
        console.warn("Invalid token for review");
      }
    }

    if (!toolSlug || !rating) {
      await trackApiRequest({
        requestId: ctx.requestId,
        correlationId: ctx.correlationId,
        route: "/api/support/review",
        method: "POST",
        startTime,
        statusCode: 400,
        toolId: toolSlug,
        errorCode: "VALIDATION_ERROR",
      });

      return createSafeErrorResponse(new Error("Tool slug and rating are required."), {
        category: "VALIDATION_ERROR",
        correlationId: ctx.correlationId,
        userMessage: "Tool slug and rating are required.",
        httpStatus: 400,
        route: "/api/support/review",
      });
    }

    const numRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const isGuest = !session?.uid;
    const reviewId = adminDb.collection("reviews").doc().id;

    // Canonical write to `reviews` collection
    const reviewData = {
      name: name || session?.name || (isGuest ? "Guest User" : "Anonymous"),
      email: session?.email || "guest@utool.in",
      rating: numRating,
      message: reviewText || (recommend ? "Recommended tool!" : "Tool review"),
      toolSlug,
      conversionId: conversionId || null,
      recommend: recommend !== false,
      uid: session?.uid || null,
      createdAt: FieldValue.serverTimestamp(),
    };

    await adminDb.collection("reviews").doc(reviewId).set(reviewData);

    // Track user event
    await trackEvent({
      eventName: "review_submitted",
      userId: session?.uid || null,
      toolId: toolSlug,
      metadata: { rating: numRating },
    });

    await trackApiRequest({
      requestId: ctx.requestId,
      correlationId: ctx.correlationId,
      route: "/api/support/review",
      method: "POST",
      startTime,
      statusCode: 200,
      userId: session?.uid,
      toolId: toolSlug,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Review submitted successfully",
        reviewId,
      },
      {
        headers: {
          "x-correlation-id": ctx.correlationId,
        },
      }
    );
  } catch (error: any) {
    await trackApiRequest({
      requestId: ctx.requestId,
      correlationId: ctx.correlationId,
      route: "/api/support/review",
      method: "POST",
      startTime,
      statusCode: 500,
      errorCode: "INTERNAL_ERROR",
    });

    return createSafeErrorResponse(error, {
      category: "INTERNAL_ERROR",
      correlationId: ctx.correlationId,
      userMessage: "Internal server error while creating review.",
      httpStatus: 500,
      route: "/api/support/review",
    });
  }
}
