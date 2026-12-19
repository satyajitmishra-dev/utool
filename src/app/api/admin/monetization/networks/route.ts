import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminContext, isQuotaExceededError, writeAdminAuditLog } from "@/lib/admin/helpers";
import {
  decryptSecret,
  encryptSecret,
  getEncryptionSetupMessage,
  isEncryptionConfigured,
  maskSecret,
} from "@/lib/ads/encryption";
import { invalidatePublicMonetizationCache, stripNetworkSecrets } from "@/lib/ads/monetization-server";
import { ADSTERRA_API_BASE, testAdsterraConnection } from "@/lib/ads/adsterra-api";
import { normalizeAdSenseClientId } from "@/lib/ads/constants";
import type { ManagedAdNetworkDoc, ManagedNetworkSlug } from "@/lib/ads/monetization-types";

export const dynamic = "force-dynamic";

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized || !adminCtx.canWrite) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const body = await req.json();

    // Test connection action (accepts either stored encrypted key or unsaved token sent in body strictly for test)
    if (body.action === "test") {
      const networkId = String(body.id || "");
      if (!networkId) return NextResponse.json({ error: "Missing network id" }, { status: 400 });

      const docRef = adminDb.collection("ad_networks").doc(networkId);
      const snap = await docRef.get();
      if (!snap.exists) return NextResponse.json({ error: "Network not found" }, { status: 404 });

      const data = snap.data() as ManagedAdNetworkDoc;
      const nowIso = new Date().toISOString();

      if (data.slug === "adsterra") {
        let tokenToTest = "";
        if (typeof body.apiToken === "string" && body.apiToken.trim()) {
          tokenToTest = body.apiToken.trim();
        } else if (data.encryptedApiKey) {
          if (!isEncryptionConfigured()) {
            return NextResponse.json({ error: getEncryptionSetupMessage() }, { status: 503 });
          }
          tokenToTest = decryptSecret(data.encryptedApiKey);
        } else {
          return NextResponse.json(
            { error: "No Adsterra API token configured for this network yet." },
            { status: 400 }
          );
        }

        try {
          const result = await testAdsterraConnection({
            apiToken: tokenToTest,
            baseUrl: data.settings?.apiBaseUrl || ADSTERRA_API_BASE,
          });
          await docRef.set(
            {
              lastTestAt: nowIso,
              lastTestStatus: "ok",
              lastTestMessage: result.message,
              integrationStatus: data.enabled ? "active" : "pending",
              updatedAt: FieldValue.serverTimestamp(),
            },
            { merge: true }
          );
          return NextResponse.json({ success: true, test: result });
        } catch (err: any) {
          const safeMsg = err?.message || "Connection test failed";
          await docRef.set(
            {
              lastTestAt: nowIso,
              lastTestStatus: "error",
              lastTestMessage: safeMsg,
              integrationStatus: "error",
              updatedAt: FieldValue.serverTimestamp(),
            },
            { merge: true }
          );
          return NextResponse.json({ success: false, error: safeMsg }, { status: 502 });
        }
      }

      if (data.slug === "adsense") {
        const pubId = normalizeAdSenseClientId(data.publisherId);
        const valid = /^ca-pub-\d{10,20}$/.test(pubId);
        const msg = valid
          ? `AdSense Publisher ID format valid (${pubId}). Live verification occurs inside Google AdSense console.`
          : "Invalid AdSense Publisher ID format. Expected ca-pub-XXXXXXXXXXXXXXXX.";
        await docRef.set(
          {
            lastTestAt: nowIso,
            lastTestStatus: valid ? "ok" : "error",
            lastTestMessage: msg,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        return NextResponse.json({ success: valid, test: { ok: valid, message: msg } });
      }

      const msg = "Custom network record validated locally. Verify live script delivery on staging before activating.";
      await docRef.set(
        { lastTestAt: nowIso, lastTestStatus: "ok", lastTestMessage: msg, updatedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
      return NextResponse.json({ success: true, test: { ok: true, message: msg } });
    }

    // Create a new ad network
    const name = String(body.name || "").trim();
    const slug = (sanitizeSlug(body.slug || name) || "custom") as ManagedNetworkSlug;
    const id = sanitizeSlug(body.id || slug) || `net-${Date.now()}`;

    if (!name) return NextResponse.json({ error: "Network name is required." }, { status: 400 });

    const docRef = adminDb.collection("ad_networks").doc(id);
    const existing = await docRef.get();
    if (existing.exists) {
      return NextResponse.json({ error: `A network with ID "${id}" already exists.` }, { status: 409 });
    }

    let encryptedApiKey = null;
    let apiKeyMasked: string | null = null;
    let hasApiKey = false;
    let apiKeyUpdatedAt: string | null = null;

    if (typeof body.apiKey === "string" && body.apiKey.trim()) {
      if (!isEncryptionConfigured()) {
        return NextResponse.json({ error: getEncryptionSetupMessage() }, { status: 503 });
      }
      encryptedApiKey = encryptSecret(body.apiKey.trim());
      apiKeyMasked = maskSecret(body.apiKey.trim());
      hasApiKey = true;
      apiKeyUpdatedAt = new Date().toISOString();
    }

    const allowedHosts = Array.isArray(body.settings?.allowedHosts)
      ? body.settings.allowedHosts.map((h: unknown) => String(h).trim()).filter(Boolean)
      : [];

    const newNetwork = {
      id,
      slug,
      name,
      enabled: Boolean(body.enabled),
      publisherId: String(body.publisherId || "").trim(),
      integrationStatus: (body.enabled ? "active" : "pending") as ManagedAdNetworkDoc["integrationStatus"],
      websiteDomain: String(body.websiteDomain || "utool.in").trim(),
      settings: {
        apiBaseUrl: body.settings?.apiBaseUrl ? String(body.settings.apiBaseUrl).trim() : "",
        domainId: body.settings?.domainId ? String(body.settings.domainId).trim() : "",
        allowedHosts,
        notes: body.settings?.notes ? String(body.settings.notes).trim() : "",
      },
      encryptedApiKey,
      hasApiKey,
      apiKeyMasked,
      apiKeyUpdatedAt,
      lastTestAt: null,
      lastTestStatus: null,
      lastTestMessage: null,
      isSystemNetwork: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    await docRef.set(newNetwork);
    invalidatePublicMonetizationCache();

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: id,
      targetEmail: name,
      action: "CREATE_AD_NETWORK",
      sourceModule: "Ads Manager",
      changedFields: [
        { field: "name", before: null, after: name },
        { field: "enabled", before: null, after: Boolean(body.enabled) },
        { field: "apiKey", before: null, after: hasApiKey ? apiKeyMasked : "none" },
      ],
      reason: `Added ad network "${name}"`,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    return NextResponse.json({
      success: true,
      network: stripNetworkSecrets({ ...newNetwork, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }),
    });
  } catch (err: any) {
    console.error("[POST /api/admin/monetization/networks] Error:", err);
    const quotaHit = isQuotaExceededError(err);
    return NextResponse.json(
      { error: quotaHit ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Upgrade to Blaze or wait for the daily reset." : err?.message || "Failed to process network request." },
      { status: quotaHit ? 429 : 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const startTime = Date.now();
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized || !adminCtx.canWrite) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const body = await req.json();
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ error: "Missing network id" }, { status: 400 });

    const docRef = adminDb.collection("ad_networks").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return NextResponse.json({ error: "Network not found" }, { status: 404 });

    const before = snap.data() as ManagedAdNetworkDoc;
    const updates: Record<string, any> = { updatedAt: FieldValue.serverTimestamp() };
    const changedFields: { field: string; before: unknown; after: unknown }[] = [];

    if (typeof body.name === "string" && body.name.trim()) {
      updates.name = body.name.trim();
      changedFields.push({ field: "name", before: before.name, after: updates.name });
    }
    if (body.enabled !== undefined) {
      updates.enabled = Boolean(body.enabled);
      updates.integrationStatus = updates.enabled ? "active" : "disabled";
      changedFields.push({ field: "enabled", before: before.enabled, after: updates.enabled });
    }
    if (typeof body.publisherId === "string") {
      const pubVal = before.slug === "adsense" ? normalizeAdSenseClientId(body.publisherId) : body.publisherId.trim();
      updates.publisherId = pubVal;
      changedFields.push({ field: "publisherId", before: before.publisherId, after: pubVal });
      if (before.slug === "adsense") {
        await adminDb.collection("settings").doc("adConfig").set({ adsensePubId: pubVal }, { merge: true });
      }
    }
    if (typeof body.websiteDomain === "string") {
      updates.websiteDomain = body.websiteDomain.trim();
    }
    if (body.settings && typeof body.settings === "object") {
      updates.settings = {
        ...(before.settings || {}),
        apiBaseUrl:
          body.settings.apiBaseUrl !== undefined ? String(body.settings.apiBaseUrl).trim() : before.settings?.apiBaseUrl || "",
        domainId:
          body.settings.domainId !== undefined ? String(body.settings.domainId).trim() : before.settings?.domainId || "",
        allowedHosts: Array.isArray(body.settings.allowedHosts)
          ? body.settings.allowedHosts.map((h: unknown) => String(h).trim()).filter(Boolean)
          : before.settings?.allowedHosts || [],
        notes: body.settings.notes !== undefined ? String(body.settings.notes).trim() : before.settings?.notes || "",
      };
      changedFields.push({ field: "settings", before: "(updated)", after: "(updated)" });
    }

    // Secret credential replacement/rotation or removal (NEVER logged in plaintext!)
    if (body.removeApiKey === true) {
      updates.encryptedApiKey = null;
      updates.hasApiKey = false;
      updates.apiKeyMasked = null;
      updates.apiKeyUpdatedAt = new Date().toISOString();
      changedFields.push({ field: "apiKey", before: before.apiKeyMasked || "set", after: "removed" });
    } else if (typeof body.apiKey === "string" && body.apiKey.trim()) {
      if (!isEncryptionConfigured()) {
        return NextResponse.json({ error: getEncryptionSetupMessage() }, { status: 503 });
      }
      const enc = encryptSecret(body.apiKey.trim());
      const masked = maskSecret(body.apiKey.trim());
      updates.encryptedApiKey = enc;
      updates.hasApiKey = true;
      updates.apiKeyMasked = masked;
      updates.apiKeyUpdatedAt = new Date().toISOString();
      changedFields.push({ field: "apiKey", before: before.apiKeyMasked || "none", after: masked });
    }

    await docRef.set(updates, { merge: true });
    invalidatePublicMonetizationCache();

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: id,
      targetEmail: before.name,
      action: body.apiKey ? "ROTATE_AD_NETWORK_SECRET" : "UPDATE_AD_NETWORK",
      sourceModule: "Ads Manager",
      changedFields,
      reason: body.reason || `Updated ad network "${before.name}"`,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    const refreshed = await docRef.get();
    return NextResponse.json({
      success: true,
      network: stripNetworkSecrets(refreshed.data() as ManagedAdNetworkDoc),
    });
  } catch (err: any) {
    console.error("[PATCH /api/admin/monetization/networks] Error:", err);
    const quotaHit = isQuotaExceededError(err);
    return NextResponse.json(
      { error: quotaHit ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Upgrade to Blaze or wait for the daily reset." : err?.message || "Failed to update ad network." },
      { status: quotaHit ? 429 : 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const startTime = Date.now();
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized || !adminCtx.canWrite) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "Missing network id" }, { status: 400 });

    const docRef = adminDb.collection("ad_networks").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return NextResponse.json({ error: "Network not found" }, { status: 404 });

    const data = snap.data() as ManagedAdNetworkDoc;
    if (data.slug === "adsense") {
      return NextResponse.json(
        { error: "Primary Google AdSense network cannot be deleted — disable it instead to preserve existing setup." },
        { status: 400 }
      );
    }

    // Refuse delete if active placements still belong to this network
    const activePls = await adminDb
      .collection("ad_placements")
      .where("networkId", "==", id)
      .where("status", "==", "active")
      .limit(1)
      .get();
    if (!activePls.empty) {
      return NextResponse.json(
        { error: "Disable or reassign all active placements on this network before removing it." },
        { status: 400 }
      );
    }

    await docRef.delete();
    invalidatePublicMonetizationCache();

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: id,
      targetEmail: data.name,
      action: "DELETE_AD_NETWORK",
      sourceModule: "Ads Manager",
      changedFields: [{ field: "network", before: data.name, after: "deleted" }],
      reason: `Removed ad network "${data.name}"`,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[DELETE /api/admin/monetization/networks] Error:", err);
    const quotaHit = isQuotaExceededError(err);
    return NextResponse.json(
      { error: quotaHit ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Upgrade to Blaze or wait for the daily reset." : err?.message || "Failed to remove network." },
      { status: quotaHit ? 429 : 500 }
    );
  }
}
