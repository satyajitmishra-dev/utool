// src/lib/observability/track-event.ts

import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { EventName, TelemetryEvent } from "./types";
import { logger } from "./logger";
import { v4 as uuidv4 } from "uuid";

export interface TrackEventOptions {
  eventName: EventName;
  userId?: string | null;
  sessionId?: string;
  toolId?: string;
  category?: string;
  metadata?: Record<string, unknown>;
  correlationId?: string;
}

/**
 * Tracks a privacy-conscious user activity event
 */
export async function trackEvent(options: TrackEventOptions): Promise<string> {
  const eventId = `evt_${uuidv4().replace(/-/g, "").substring(0, 16)}`;
  const now = new Date();

  const eventRecord: TelemetryEvent = {
    id: eventId,
    eventName: options.eventName,
    timestamp: now.toISOString(),
    userId: options.userId || null,
    sessionId: options.sessionId,
    toolId: options.toolId,
    category: options.category,
    metadata: options.metadata || {},
  };

  try {
    if (!adminDb) {
      logger.warn("adminDb not initialized, skipped writing event to Firestore", {
        context: "trackEvent",
        correlationId: options.correlationId,
      });
      return eventId;
    }

    // Write to analytics_events collection
    await adminDb.collection("analytics_events").doc(eventId).set({
      ...eventRecord,
      createdAt: FieldValue.serverTimestamp(),
    });

    logger.debug(`Event tracked: ${options.eventName}`, {
      context: "trackEvent",
      correlationId: options.correlationId,
      userId: options.userId,
      data: { toolId: options.toolId, category: options.category },
    });
  } catch (err) {
    // Non-fatal: analytics recording must never break primary user operations
    logger.error("Failed to record analytics event to Firestore", {
      context: "trackEvent",
      correlationId: options.correlationId,
      error: err,
    });
  }

  return eventId;
}
