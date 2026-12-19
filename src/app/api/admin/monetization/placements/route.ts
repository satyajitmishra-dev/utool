import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminContext, isQuotaExceededError, serializeForAudit, writeAdminAuditLog } from "@/lib/admin/helpers";
import { DEFAULT_EXCLUDED_ROUTES, getManagedAdNetworks, invalidatePublicMonetizationCache } from "@/lib/ads/monetization-server";
import { validateAdPlacementConfig } from "@/lib/ads/script-validator";
import type { ManagedAdFormat, PlacementPosition, PlacementStatus } from "@/lib/ads/monetization-types";

export const dynamic = "force-dynamic";

const ALLOWED_FORMATS: ManagedAdFormat[] = [
  "banner",
  "native",
  "popunder",
  "smartlink",
  "social-bar",
  "custom-script",
];

const ALLOWED_STATUSES: PlacementStatus[] = [
  "draft",
  "pending_config",
  "active",
  "paused",
  "disabled",
];

function sanitizeDocId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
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

    // Validate-only action for the admin script editor preview
    if (body.action === "validate") {
      const networks = await getManagedAdNetworks();
      const network = networks.find((n) => n.id === body.networkId);
      const validation = validateAdPlacementConfig({
        format: body.format || "banner",
        scriptCode: body.scriptCode,
        destinationUrl: body.destinationUrl,
        adUnitId: body.adUnitId,
        extraAllowedHosts: network?.settings?.allowedHosts || [],
      });
      return NextResponse.json({ success: true, validation });
    }

    // Duplicate existing placement (always created disabled)
    if (body.action === "duplicate" && body.sourceId) {
      const srcSnap = await adminDb.collection("ad_placements").doc(String(body.sourceId)).get();
      if (!srcSnap.exists) return NextResponse.json({ error: "Source placement not found." }, { status: 404 });
      const src = srcSnap.data()!;
      const newRef = adminDb.collection("ad_placements").doc();
      const copy = {
        ...src,
        id: newRef.id,
        name: `${src.name} (Copy)`,
        status: "disabled" as PlacementStatus,
        requiresApprovalConfirmed: false,
        version: 1,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: user.email || user.uid,
      };
      await newRef.set(copy);
      invalidatePublicMonetizationCache();

      await writeAdminAuditLog({
        adminUid: user.uid,
        adminEmail: user.email || "unknown",
        targetUid: newRef.id,
        targetEmail: copy.name,
        action: "DUPLICATE_AD_PLACEMENT",
        sourceModule: "Ads Manager",
        changedFields: [{ field: "duplicatedFrom", before: src.id, after: newRef.id }],
        reason: `Duplicated placement "${src.name}"`,
        ipAddress: req.headers.get("x-forwarded-for") || "server",
        userAgent: req.headers.get("user-agent") || "unknown",
        executionDurationMs: Date.now() - startTime,
      });

      return NextResponse.json({ success: true, placement: { ...copy, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } });
    }

    // Create new placement
    const name = String(body.name || "").trim();
    const networkId = String(body.networkId || "adsense").trim();
    const format: ManagedAdFormat = ALLOWED_FORMATS.includes(body.format) ? body.format : "banner";
    const status: PlacementStatus = ALLOWED_STATUSES.includes(body.status) ? body.status : "disabled";

    if (!name) return NextResponse.json({ error: "Placement name is required." }, { status: 400 });

    const networks = await getManagedAdNetworks();
    const network = networks.find((n) => n.id === networkId);
    if (!network) return NextResponse.json({ error: `Network "${networkId}" does not exist.` }, { status: 400 });

    const validation = validateAdPlacementConfig({
      format,
      scriptCode: body.scriptCode,
      destinationUrl: body.destinationUrl,
      adUnitId: body.adUnitId,
      extraAllowedHosts: network.settings?.allowedHosts || [],
    });

    if (status === "active" && !validation.valid) {
      return NextResponse.json(
        { error: `Cannot publish invalid configuration: ${validation.errors.join(" ")}`, validation },
        { status: 400 }
      );
    }

    const isDisruptive = format === "popunder" || format === "social-bar" || format === "smartlink";
    if (status === "active" && isDisruptive && !body.requiresApprovalConfirmed) {
      return NextResponse.json(
        { error: "Explicit approval confirmation is required before activating Popunder, Social Bar, or Smartlink placements." },
        { status: 400 }
      );
    }

    const idBase = sanitizeDocId(body.id || `${networkId}-${name}`) || `pl-${Date.now()}`;
    const docRef = adminDb.collection("ad_placements").doc(idBase);
    const exists = await docRef.get();
    const finalRef = exists.exists ? adminDb.collection("ad_placements").doc() : docRef;

    const newPlacement = {
      id: finalRef.id,
      name,
      placementId: String(body.placementId || finalRef.id).trim(),
      networkId,
      format,
      scriptCode: String(body.scriptCode || ""),
      destinationUrl: String(body.destinationUrl || "").trim(),
      targetRoutes: Array.isArray(body.targetRoutes) && body.targetRoutes.length > 0
        ? body.targetRoutes.map((r: unknown) => String(r).trim()).filter(Boolean)
        : ["/", "/blog/*"],
      excludedRoutes: Array.isArray(body.excludedRoutes)
        ? body.excludedRoutes.map((r: unknown) => String(r).trim()).filter(Boolean)
        : DEFAULT_EXCLUDED_ROUTES,
      devices: {
        desktop: body.devices?.desktop !== false,
        mobile: body.devices?.mobile !== false,
        tablet: body.devices?.tablet !== false,
      },
      position: (body.position || (format === "smartlink" ? "sponsored-link" : "tool-below")) as PlacementPosition,
      priority: Number(body.priority) || 50,
      status,
      startAt: body.startAt ? String(body.startAt) : null,
      endAt: body.endAt ? String(body.endAt) : null,
      requiresApprovalConfirmed: Boolean(body.requiresApprovalConfirmed),
      adUnitId: String(body.adUnitId || "").trim(),
      sizes: body.sizes || { mobile: "auto", tablet: "auto", desktop: "auto" },
      notes: String(body.notes || "").trim(),
      version: 1,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: user.email || user.uid,
    };

    await finalRef.set(newPlacement);
    invalidatePublicMonetizationCache();

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: finalRef.id,
      targetEmail: name,
      action: "CREATE_AD_PLACEMENT",
      sourceModule: "Ads Manager",
      changedFields: [
        { field: "format", before: null, after: format },
        { field: "networkId", before: null, after: networkId },
        { field: "status", before: null, after: status },
      ],
      reason: `Created placement "${name}" (${format})`,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    return NextResponse.json({
      success: true,
      validation,
      placement: { ...newPlacement, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    });
  } catch (err: any) {
    console.error("[POST /api/admin/monetization/placements] Error:", err);
    const quotaHit = isQuotaExceededError(err);
    return NextResponse.json(
      { error: quotaHit ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Upgrade to Blaze or wait for the daily reset." : err?.message || "Failed to create placement." },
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
    if (!id) return NextResponse.json({ error: "Missing placement id" }, { status: 400 });

    const docRef = adminDb.collection("ad_placements").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return NextResponse.json({ error: "Placement not found." }, { status: 404 });

    const before = snap.data()!;
    const nextFormat: ManagedAdFormat = ALLOWED_FORMATS.includes(body.format) ? body.format : before.format;
    const nextStatus: PlacementStatus = ALLOWED_STATUSES.includes(body.status) ? body.status : before.status;
    const nextNetworkId = typeof body.networkId === "string" ? body.networkId.trim() : before.networkId;
    const nextScriptCode = body.scriptCode !== undefined ? String(body.scriptCode) : before.scriptCode || "";
    const nextDestUrl = body.destinationUrl !== undefined ? String(body.destinationUrl).trim() : before.destinationUrl || "";
    const nextAdUnitId = body.adUnitId !== undefined ? String(body.adUnitId).trim() : before.adUnitId || "";
    const nextApproval =
      body.requiresApprovalConfirmed !== undefined
        ? Boolean(body.requiresApprovalConfirmed)
        : Boolean(before.requiresApprovalConfirmed);

    const networks = await getManagedAdNetworks();
    const network = networks.find((n) => n.id === nextNetworkId);

    const validation = validateAdPlacementConfig({
      format: nextFormat,
      scriptCode: nextScriptCode,
      destinationUrl: nextDestUrl,
      adUnitId: nextAdUnitId,
      extraAllowedHosts: network?.settings?.allowedHosts || [],
    });

    if (nextStatus === "active" && !validation.valid) {
      return NextResponse.json(
        { error: `Cannot publish invalid configuration: ${validation.errors.join(" ")}`, validation },
        { status: 400 }
      );
    }

    const isDisruptive = nextFormat === "popunder" || nextFormat === "social-bar" || nextFormat === "smartlink";
    if (nextStatus === "active" && isDisruptive && !nextApproval) {
      return NextResponse.json(
        { error: "Confirm provider approval & AdSense review checklist before activating this format." },
        { status: 400 }
      );
    }

    const updates: Record<string, any> = {
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: user.email || user.uid,
      version: (Number(before.version) || 1) + 1,
    };

    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.placementId !== undefined) updates.placementId = String(body.placementId).trim();
    if (body.networkId !== undefined) updates.networkId = nextNetworkId;
    if (body.format !== undefined) updates.format = nextFormat;
    if (body.scriptCode !== undefined) updates.scriptCode = nextScriptCode;
    if (body.destinationUrl !== undefined) updates.destinationUrl = nextDestUrl;
    if (body.draftScriptCode !== undefined) updates.draftScriptCode = String(body.draftScriptCode);
    if (body.draftDestinationUrl !== undefined) updates.draftDestinationUrl = String(body.draftDestinationUrl);
    if (Array.isArray(body.targetRoutes)) {
      updates.targetRoutes = body.targetRoutes.map((r: unknown) => String(r).trim()).filter(Boolean);
    }
    if (Array.isArray(body.excludedRoutes)) {
      updates.excludedRoutes = body.excludedRoutes.map((r: unknown) => String(r).trim()).filter(Boolean);
    }
    if (body.devices && typeof body.devices === "object") {
      updates.devices = {
        desktop: Boolean(body.devices.desktop),
        mobile: Boolean(body.devices.mobile),
        tablet: Boolean(body.devices.tablet),
      };
    }
    if (body.position !== undefined) updates.position = body.position;
    if (body.priority !== undefined) updates.priority = Number(body.priority) || 50;
    if (body.status !== undefined) updates.status = nextStatus;
    if (body.startAt !== undefined) updates.startAt = body.startAt || null;
    if (body.endAt !== undefined) updates.endAt = body.endAt || null;
    if (body.requiresApprovalConfirmed !== undefined) updates.requiresApprovalConfirmed = nextApproval;
    if (body.adUnitId !== undefined) updates.adUnitId = nextAdUnitId;
    if (body.sizes && typeof body.sizes === "object") updates.sizes = body.sizes;
    if (body.notes !== undefined) updates.notes = String(body.notes).trim();

    await docRef.set(updates, { merge: true });
    invalidatePublicMonetizationCache();

    // Sync legacy `settings/adConfig` if editing a migrated AdSense placement
    if (id.startsWith("adsense-")) {
      const legacyKey = id.replace(/^adsense-/, "");
      const legacyUpdate: Record<string, any> = {};
      if (updates.status !== undefined) legacyUpdate[`placements.${legacyKey}.enabled`] = updates.status === "active";
      if (updates.adUnitId !== undefined) legacyUpdate[`placements.${legacyKey}.adUnitId`] = updates.adUnitId;
      if (updates.devices !== undefined) legacyUpdate[`placements.${legacyKey}.devices`] = updates.devices;
      if (updates.sizes !== undefined) legacyUpdate[`placements.${legacyKey}.sizes`] = updates.sizes;
      if (Object.keys(legacyUpdate).length > 0) {
        await adminDb.collection("settings").doc("adConfig").update(legacyUpdate).catch(() => null);
      }
    }

    const changedFields = Object.keys(updates)
      .filter((k) => k !== "updatedAt" && k !== "updatedBy" && k !== "version")
      .map((k) => ({
        field: k,
        before: k.includes("Script") ? `(length ${(before[k] || "").length})` : serializeForAudit(before[k]),
        after: k.includes("Script") ? `(length ${(updates[k] || "").length})` : serializeForAudit(updates[k]),
      }));

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: id,
      targetEmail: before.name,
      action:
        updates.status === "active" && before.status !== "active"
          ? "PUBLISH_AD_PLACEMENT"
          : updates.status && updates.status !== "active" && before.status === "active"
          ? "DISABLE_AD_PLACEMENT"
          : "UPDATE_AD_PLACEMENT",
      sourceModule: "Ads Manager",
      changedFields,
      reason: body.reason || `Updated placement "${before.name}"`,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    const refreshed = await docRef.get();
    return NextResponse.json({
      success: true,
      validation,
      placement: { id: refreshed.id, ...refreshed.data() },
    });
  } catch (err: any) {
    console.error("[PATCH /api/admin/monetization/placements] Error:", err);
    const quotaHit = isQuotaExceededError(err);
    return NextResponse.json(
      { error: quotaHit ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Upgrade to Blaze or wait for the daily reset." : err?.message || "Failed to update placement." },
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
    if (!id) return NextResponse.json({ error: "Missing placement id" }, { status: 400 });

    const docRef = adminDb.collection("ad_placements").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return NextResponse.json({ error: "Placement not found." }, { status: 404 });

    const data = snap.data()!;
    await docRef.delete();
    invalidatePublicMonetizationCache();

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: id,
      targetEmail: data.name,
      action: "DELETE_AD_PLACEMENT",
      sourceModule: "Ads Manager",
      changedFields: [{ field: "placement", before: data.name, after: "deleted" }],
      reason: `Deleted placement "${data.name}"`,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[DELETE /api/admin/monetization/placements] Error:", err);
    const quotaHit = isQuotaExceededError(err);
    return NextResponse.json(
      { error: quotaHit ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Upgrade to Blaze or wait for the daily reset." : err?.message || "Failed to delete placement." },
      { status: quotaHit ? 429 : 500 }
    );
  }
}
