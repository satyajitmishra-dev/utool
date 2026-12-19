import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminContext, isQuotaExceededError, serializeForAudit, writeAdminAuditLog } from "@/lib/admin/helpers";
import { DEFAULT_EXCLUDED_ROUTES, getManagedAdSettings, invalidatePublicMonetizationCache } from "@/lib/ads/monetization-server";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest) {
  const startTime = Date.now();
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized || !adminCtx.canWrite) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const body = await req.json();
    const before = await getManagedAdSettings();

    const excludedRoutes = Array.isArray(body.excludedRoutes)
      ? body.excludedRoutes.map((r: unknown) => String(r).trim()).filter(Boolean)
      : before.excludedRoutes || DEFAULT_EXCLUDED_ROUTES;

    const updates = {
      globalEnabled: body.globalEnabled !== undefined ? Boolean(body.globalEnabled) : before.globalEnabled,
      emergencyKillSwitch: body.emergencyKillSwitch !== undefined ? Boolean(body.emergencyKillSwitch) : before.emergencyKillSwitch,
      showToGuests: body.showToGuests !== undefined ? Boolean(body.showToGuests) : before.showToGuests,
      showToLoggedIn: body.showToLoggedIn !== undefined ? Boolean(body.showToLoggedIn) : before.showToLoggedIn,
      showToPro: body.showToPro !== undefined ? Boolean(body.showToPro) : before.showToPro,
      requireConsentBeforeAds:
        body.requireConsentBeforeAds !== undefined ? Boolean(body.requireConsentBeforeAds) : before.requireConsentBeforeAds,
      frequencyCap: Math.max(0, Number(body.frequencyCap ?? before.frequencyCap) || 0),
      sessionMinDelay: Math.max(0, Number(body.sessionMinDelay ?? before.sessionMinDelay) || 0),
      excludedRoutes,
      syncEnabled: body.syncEnabled !== undefined ? Boolean(body.syncEnabled) : before.syncEnabled,
      syncIntervalHours: Math.max(1, Math.min(24, Number(body.syncIntervalHours ?? before.syncIntervalHours) || 6)),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: user.email || user.uid,
    };

    await adminDb.collection("ad_settings").doc("global").set(updates, { merge: true });
    invalidatePublicMonetizationCache();

    // Keep legacy `settings/adConfig` synchronized for zero-breakage backward compatibility
    await adminDb.collection("settings").doc("adConfig").set(
      {
        enabled: updates.globalEnabled,
        emergencyKillSwitch: updates.emergencyKillSwitch,
        frequencyCap: updates.frequencyCap,
        sessionMinDelay: updates.sessionMinDelay,
      },
      { merge: true }
    );

    const changedFields = Object.keys(updates)
      .filter((k) => k !== "updatedAt" && k !== "updatedBy")
      .filter((k) => JSON.stringify((before as any)[k]) !== JSON.stringify((updates as any)[k]))
      .map((k) => ({
        field: k,
        before: serializeForAudit((before as any)[k]),
        after: serializeForAudit((updates as any)[k]),
      }));

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      action: updates.emergencyKillSwitch ? "EMERGENCY_AD_SHUTDOWN" : "UPDATE_MONETIZATION_SETTINGS",
      sourceModule: "Ads Manager",
      changedFields,
      reason: updates.emergencyKillSwitch
        ? "Emergency ad shutdown switch enabled"
        : "Updated centralized monetization controls",
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    const refreshed = await getManagedAdSettings();
    return NextResponse.json({ success: true, settings: refreshed });
  } catch (err: any) {
    console.error("[PUT /api/admin/monetization/settings] Error:", err);
    const quotaHit = isQuotaExceededError(err);
    return NextResponse.json(
      { error: quotaHit ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Upgrade to Blaze or wait for the daily reset." : err?.message || "Failed to update ad settings." },
      { status: quotaHit ? 429 : 500 }
    );
  }
}
