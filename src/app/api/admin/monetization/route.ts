import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { getAdminContext, isQuotaExceededError, toDateSafe } from "@/lib/admin/helpers";
import {
  ensureMonetizationInitialized,
  getManagedAdNetworks,
  getManagedAdPlacements,
  getManagedAdSettings,
  stripNetworkSecrets,
} from "@/lib/ads/monetization-server";
import { getProviderAnalyticsSummary } from "@/lib/ads/adsterra-api";
import { getEncryptionSetupMessage, isEncryptionConfigured } from "@/lib/ads/encryption";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized) return NextResponse.json({ error: "Permission Denied" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate") || undefined;
    const finishDate = searchParams.get("finishDate") || undefined;
    const networkId = searchParams.get("networkId") || undefined;

    await ensureMonetizationInitialized(user.email || user.uid);

    const [settings, rawNetworks, placements, techSnap] = await Promise.all([
      getManagedAdSettings(),
      getManagedAdNetworks(),
      getManagedAdPlacements(),
      adminDb.collection("ad_events").limit(250).get().catch(() => null),
    ]);
    const providerAnalytics = await getProviderAnalyticsSummary({
      startDate,
      finishDate,
      networkId,
      existingSettings: settings,
    });

    const networks = rawNetworks.map(stripNetworkSecrets);

    // Internal technical diagnostics (separate from provider billable impressions!)
    let scriptAttempts = 0;
    let scriptFailures = 0;
    let configFailures = 0;
    let renderAttempts = 0;
    let loadSuccesses = 0;
    let blockedCount = 0;
    const techByPlacement: Record<string, { attempts: number; failures: number; lastError: string | null }> = {};

    const startMs = startDate ? new Date(`${startDate}T00:00:00.000Z`).getTime() : 0;
    const endMs = finishDate ? new Date(`${finishDate}T23:59:59.999Z`).getTime() : Number.MAX_SAFE_INTEGER;

    if (techSnap) {
      techSnap.docs.forEach((doc) => {
        const ev = doc.data();
        const evDate = toDateSafe(ev.timestamp);
        if (evDate && (evDate.getTime() < startMs || evDate.getTime() > endMs)) return;

        const plId = String(ev.placementId || "unknown");
        if (!techByPlacement[plId]) techByPlacement[plId] = { attempts: 0, failures: 0, lastError: null };

        const t = String(ev.eventType || "");
        if (t === "requested") {
          renderAttempts++;
          techByPlacement[plId].attempts++;
        } else if (t === "script_attempt") {
          scriptAttempts++;
          techByPlacement[plId].attempts++;
        } else if (t === "script_failed") {
          scriptFailures++;
          techByPlacement[plId].failures++;
          techByPlacement[plId].lastError = String(ev.errorMessage || "Script failed to load");
        } else if (t === "failed") {
          scriptFailures++;
          techByPlacement[plId].failures++;
          techByPlacement[plId].lastError = String(ev.errorMessage || "Ad load failed");
        } else if (t === "config_error") {
          configFailures++;
          techByPlacement[plId].failures++;
          techByPlacement[plId].lastError = String(ev.errorMessage || "Configuration error");
        } else if (t === "blocked") {
          blockedCount++;
        } else if (t === "loaded" || t === "filled") {
          loadSuccesses++;
        }
      });
    }

    const overview = {
      totalNetworks: networks.length,
      activeNetworks: networks.filter((n) => n.enabled).length,
      totalPlacements: placements.length,
      activePlacements: placements.filter((p) => p.status === "active").length,
      disabledPlacements: placements.filter((p) => p.status !== "active").length,
      scriptFailures,
      lastSyncedAt: settings.lastSyncedAt,
      lastSyncStatus: settings.lastSyncStatus,
      lastSyncError: settings.lastSyncError,
    };

    const technicalDiagnostics = {
      renderAttempts,
      scriptAttempts,
      loadSuccesses,
      scriptFailures,
      configFailures,
      blockedCount,
      byPlacement: Object.entries(techByPlacement)
        .map(([placementId, v]) => ({ placementId, ...v }))
        .sort((a, b) => b.failures - a.failures || b.attempts - a.attempts),
      eventsScanned: techSnap ? techSnap.size : 0,
    };

    return NextResponse.json({
      success: true,
      encryptionConfigured: isEncryptionConfigured(),
      encryptionWarning: isEncryptionConfigured() ? null : getEncryptionSetupMessage(),
      overview,
      settings,
      networks,
      placements,
      providerAnalytics,
      technicalDiagnostics,
    });
  } catch (err: any) {
    console.error("[GET /api/admin/monetization] Error:", err);
    const quotaHit = isQuotaExceededError(err);
    return NextResponse.json(
      { error: quotaHit ? "Firestore quota exceeded (RESOURCE_EXHAUSTED)." : "Failed to load monetization dashboard." },
      { status: quotaHit ? 429 : 500 }
    );
  }
}
