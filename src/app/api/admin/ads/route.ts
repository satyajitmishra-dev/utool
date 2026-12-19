import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { DEFAULT_GLOBAL_AD_CONFIG } from "@/lib/ads/config";
import { normalizeAdSenseClientId } from "@/lib/ads/constants";
import { GlobalAdConfig } from "@/lib/ads/types";
import {
  getAdminContext,
  isQuotaExceededError,
  serializeForAudit,
  toDateSafe,
  writeAdminAuditLog,
} from "@/lib/admin/helpers";

export const dynamic = "force-dynamic";

export interface RealAdAnalyticsPayload {
  impressions: number;
  loaded: number;
  requested: number;
  filled: number;
  failed: number;
  clicks: number;
  ctr: number | null;
  fillRate: number | null;
  wowImpressionsChangePercent: number | null;
  priorPeriodImpressions: number;
  history: {
    date: string;
    impressions: number;
    requests: number;
    filled: number;
    failed: number;
    clicks: number;
  }[];
  byPlacement: {
    placementId: string;
    impressions: number;
    clicks: number;
    failed: number;
  }[];
  byDevice: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
  totalEventsScanned: number;
  truncated: boolean;
}

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const notices: string[] = [];

    // 1. Live settings/adConfig from Firestore
    let config: GlobalAdConfig = {
      ...DEFAULT_GLOBAL_AD_CONFIG,
      placements: { ...DEFAULT_GLOBAL_AD_CONFIG.placements },
    };
    let configExistsInDb = false;

    try {
      const docSnap = await adminDb.collection("settings").doc("adConfig").get();
      if (docSnap.exists) {
        configExistsInDb = true;
        const dbData = docSnap.data() as Partial<GlobalAdConfig>;
        config = {
          ...DEFAULT_GLOBAL_AD_CONFIG,
          ...dbData,
          placements: {
            ...DEFAULT_GLOBAL_AD_CONFIG.placements,
            ...(dbData.placements || {}),
          },
        };
      }
    } catch (err: any) {
      if (isQuotaExceededError(err)) {
        notices.push("Firestore daily quota exceeded while reading ad configuration.");
      } else {
        notices.push(`Could not read settings/adConfig: ${err?.message || "Unknown error"}`);
      }
    }

    // 2. Real ad_events telemetry over the last 14 days
    const now = new Date();
    const dayKeys: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      dayKeys.push(d.toISOString().split("T")[0]);
    }
    const currentWeekStart = new Date(dayKeys[0] + "T00:00:00.000Z");
    const priorWeekStart = new Date(currentWeekStart.getTime() - 7 * 24 * 60 * 60 * 1000);

    const dayBuckets: Record<
      string,
      { impressions: number; requests: number; filled: number; failed: number; clicks: number }
    > = {};
    dayKeys.forEach((k) => {
      dayBuckets[k] = { impressions: 0, requests: 0, filled: 0, failed: 0, clicks: 0 };
    });

    let impressions = 0;
    let loaded = 0;
    let requested = 0;
    let filled = 0;
    let failed = 0;
    let clicks = 0;
    let priorPeriodImpressions = 0;
    let totalEventsScanned = 0;
    let truncated = false;

    const placementMap: Record<string, { impressions: number; clicks: number; failed: number }> = {};
    const byDevice = { mobile: 0, tablet: 0, desktop: 0 };

    try {
      const EVENT_LIMIT = 3000;
      const snap = await adminDb
        .collection("ad_events")
        .orderBy("timestamp", "desc")
        .limit(EVENT_LIMIT)
        .get()
        .catch(() => adminDb.collection("ad_events").limit(EVENT_LIMIT).get());

      totalEventsScanned = snap.size;
      truncated = snap.size >= EVENT_LIMIT;

      snap.docs.forEach((doc) => {
        const ev = doc.data();
        const evDate = toDateSafe(ev.timestamp);
        if (!evDate) return;

        const evType = String(ev.eventType || "");
        const placementId = String(ev.placementId || "unknown");
        const device = String(ev.device || "desktop");

        if (evDate >= priorWeekStart && evDate < currentWeekStart) {
          if (evType === "visible") priorPeriodImpressions++;
          return;
        }
        if (evDate < currentWeekStart) return;

        const dateStr = evDate.toISOString().split("T")[0];
        const bucket = dayBuckets[dateStr];

        if (!placementMap[placementId]) {
          placementMap[placementId] = { impressions: 0, clicks: 0, failed: 0 };
        }

        if (evType === "visible") {
          impressions++;
          if (bucket) bucket.impressions++;
          placementMap[placementId].impressions++;
          if (device === "mobile" || device === "tablet" || device === "desktop") {
            byDevice[device]++;
          }
        } else if (evType === "loaded") {
          loaded++;
        } else if (evType === "requested") {
          requested++;
          if (bucket) bucket.requests++;
        } else if (evType === "filled") {
          filled++;
          if (bucket) bucket.filled++;
        } else if (evType === "failed") {
          failed++;
          if (bucket) bucket.failed++;
          placementMap[placementId].failed++;
        } else if (evType === "clicked") {
          clicks++;
          if (bucket) bucket.clicks++;
          placementMap[placementId].clicks++;
        }
      });
    } catch (err: any) {
      if (isQuotaExceededError(err)) {
        notices.push("Firestore daily quota exceeded while reading ad_events telemetry.");
      } else {
        notices.push(`Could not read ad_events: ${err?.message || "Unknown error"}`);
      }
    }

    const effectiveImpressions = impressions > 0 ? impressions : loaded;
    const ctr = effectiveImpressions > 0 ? clicks / effectiveImpressions : null;
    const fillRate = requested > 0 ? filled / requested : null;
    const wowImpressionsChangePercent =
      priorPeriodImpressions > 0
        ? parseFloat((((impressions - priorPeriodImpressions) / priorPeriodImpressions) * 100).toFixed(1))
        : null;

    const history = dayKeys.map((date) => ({
      date,
      ...dayBuckets[date],
    }));

    const byPlacement = Object.entries(placementMap)
      .map(([placementId, stats]) => ({ placementId, ...stats }))
      .sort((a, b) => b.impressions + b.clicks - (a.impressions + a.clicks));

    const analytics: RealAdAnalyticsPayload = {
      impressions: effectiveImpressions,
      loaded,
      requested,
      filled,
      failed,
      clicks,
      ctr,
      fillRate,
      wowImpressionsChangePercent,
      priorPeriodImpressions,
      history,
      byPlacement,
      byDevice,
      totalEventsScanned,
      truncated,
    };

    return NextResponse.json({
      success: true,
      config,
      configExistsInDb,
      analytics,
      systemNotice:
        notices.length > 0
          ? { type: "warning", message: notices.join(" ") }
          : undefined,
    });
  } catch (error: any) {
    console.error("GET /api/admin/ads error:", error);
    return NextResponse.json({ error: "Failed to load ad settings and telemetry" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const startTime = Date.now();
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized || !adminCtx.canWrite) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const body = (await req.json()) as Partial<GlobalAdConfig>;
    const normalizedPubId = body.adsensePubId
      ? normalizeAdSenseClientId(body.adsensePubId)
      : DEFAULT_GLOBAL_AD_CONFIG.adsensePubId;

    const sanitizedConfig: GlobalAdConfig = {
      enabled: Boolean(body.enabled),
      emergencyKillSwitch: Boolean(body.emergencyKillSwitch),
      activeProvider: body.activeProvider || DEFAULT_GLOBAL_AD_CONFIG.activeProvider,
      debugMode: Boolean(body.debugMode),
      testAds: Boolean(body.testAds),
      adsensePubId: normalizedPubId,
      frequencyCap: Math.max(0, Number(body.frequencyCap) || 0),
      sessionMinDelay: Math.max(0, Number(body.sessionMinDelay) || 0),
      placements: body.placements || DEFAULT_GLOBAL_AD_CONFIG.placements,
    };

    const docRef = adminDb.collection("settings").doc("adConfig");
    const beforeSnap = await docRef.get();
    const beforeData = beforeSnap.exists ? beforeSnap.data() || {} : {};

    await docRef.set(sanitizedConfig);

    const changedFields = Object.keys(sanitizedConfig)
      .filter((k) => JSON.stringify(beforeData[k]) !== JSON.stringify((sanitizedConfig as any)[k]))
      .map((k) => ({
        field: k,
        before: k === "placements" ? "(placements config)" : serializeForAudit(beforeData[k]),
        after: k === "placements" ? "(updated placements)" : serializeForAudit((sanitizedConfig as any)[k]),
      }));

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      action: "UPDATE_AD_CONFIG",
      sourceModule: "Ads Control Center",
      changedFields,
      reason: sanitizedConfig.emergencyKillSwitch
        ? "Saved ad config with Emergency Kill Switch ENABLED"
        : "Updated advertisement configuration",
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    return NextResponse.json({ success: true, config: sanitizedConfig });
  } catch (error: any) {
    console.error("PUT /api/admin/ads error:", error);
    const quotaHit = isQuotaExceededError(error);
    return NextResponse.json(
      {
        error: quotaHit
          ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED)."
          : error?.message || "Failed to save ad configuration",
      },
      { status: quotaHit ? 429 : 500 }
    );
  }
}
