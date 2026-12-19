import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { FieldValue } from "firebase-admin/firestore";
import {
  getAdminContext,
  serializeForAudit,
  toISOStringSafe,
  writeAdminAuditLog,
} from "@/lib/admin/helpers";

export const dynamic = "force-dynamic";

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

    const snapshot = await adminDb.collection("organizations").orderBy("createdAt", "desc").get();

    // Enrich with real member storage + owner info
    const orgs = await Promise.all(
      snapshot.docs.map(async (doc) => {
        const data = doc.data();
        const members: string[] = Array.isArray(data.members) ? data.members : [];
        let computedStorageBytes = Number(data.sharedStorageBytes) || 0;
        let ownerEmail: string | null = null;
        let ownerName: string | null = null;

        try {
          const uniqueMemberIds = Array.from(new Set([data.ownerId, ...members].filter(Boolean))).slice(0, 30);
          if (uniqueMemberIds.length > 0) {
            const memberSnaps = await Promise.all(
              uniqueMemberIds.map((mId) => adminDb.collection("users").doc(mId).get())
            );
            let sumStorage = 0;
            memberSnaps.forEach((snap) => {
              if (!snap.exists) return;
              const md = snap.data() || {};
              const memberStorage =
                Number(md.quotaBalances?.storage_bytes?.used) || Number(md.storageUsedBytes) || 0;
              sumStorage += memberStorage;
              if (snap.id === data.ownerId) {
                ownerEmail = md.email || null;
                ownerName = md.displayName || md.name || null;
              }
            });
            computedStorageBytes = Math.max(computedStorageBytes, sumStorage);
          }
        } catch {
          // Keep stored org values if member lookups fail
        }

        return {
          id: doc.id,
          ...data,
          members,
          ownerEmail,
          ownerName,
          sharedStorageBytes: computedStorageBytes,
          createdAt: toISOStringSafe(data.createdAt),
          updatedAt: toISOStringSafe(data.updatedAt),
        };
      })
    );

    return NextResponse.json({ success: true, organizations: orgs });
  } catch (error: any) {
    console.error("GET organizations error:", error);
    return NextResponse.json({ error: "Failed to fetch organizations" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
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

    const body = await req.json();
    const {
      name,
      ownerId: rawOwnerIdentifier,
      subscriptionTier = "enterprise",
      maxSeats = 20,
      maxStorageBytes = 100 * 1024 * 1024 * 1024,
    } = body;

    if (!name?.trim() || !rawOwnerIdentifier?.trim()) {
      return NextResponse.json({ error: "Missing organization name or owner UID/email" }, { status: 400 });
    }

    const seatsNum = Math.max(2, Number(maxSeats) || 20);
    const storageNum = Math.max(1024 * 1024, Number(maxStorageBytes) || 100 * 1024 * 1024 * 1024);

    // Resolve owner by UID or email
    let ownerSnap: FirebaseFirestore.DocumentSnapshot = await adminDb
      .collection("users")
      .doc(rawOwnerIdentifier.trim())
      .get();

    if (!ownerSnap.exists && rawOwnerIdentifier.includes("@")) {
      const byEmail = await adminDb
        .collection("users")
        .where("email", "==", rawOwnerIdentifier.trim())
        .limit(1)
        .get();
      if (!byEmail.empty) ownerSnap = byEmail.docs[0];
    }

    if (!ownerSnap.exists) {
      return NextResponse.json({ error: "Owner user account not found in Firestore." }, { status: 404 });
    }

    const ownerId = ownerSnap.id;
    const ownerData = ownerSnap.data() || {};

    const orgRef = adminDb.collection("organizations").doc();
    const orgId = orgRef.id;

    const newOrg = {
      id: orgId,
      name: name.trim(),
      ownerId,
      members: [ownerId],
      invitedEmails: [],
      subscriptionTier,
      maxSeats: seatsNum,
      sharedStorageBytes: Number(ownerData.quotaBalances?.storage_bytes?.used) || Number(ownerData.storageUsedBytes) || 0,
      maxStorageBytes: storageNum,
      teamQuotas: {
        dailyAICredits: subscriptionTier === "enterprise" ? 500 : 100,
        monthlyCredits: subscriptionTier === "enterprise" ? 20000 : 5000,
        concurrentJobs: subscriptionTier === "enterprise" ? 20 : 5,
      },
      departments: ["Engineering", "Product", "Operations"],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    await orgRef.set(newOrg);

    await ownerSnap.ref.update({
      organizationId: orgId,
      organizationRole: "admin",
      subscriptionTier,
      tier: subscriptionTier,
      subscriptionStatus: "active",
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: ownerId,
      targetEmail: ownerData.email || undefined,
      action: "CREATE_ORGANIZATION",
      sourceModule: "Organizations Panel",
      changedFields: [{ field: "organization", before: null, after: `${name.trim()} (${orgId})` }],
      executionDurationMs: Date.now() - startTime,
      reason: `Created B2B team organization: ${name.trim()}`,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
    });

    return NextResponse.json({ success: true, organization: { ...newOrg, ownerEmail: ownerData.email || null } });
  } catch (error: any) {
    console.error("POST organizations error:", error);
    return NextResponse.json({ error: error.message || "Failed to create organization" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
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

    const body = await req.json();
    const { id, name, maxSeats, maxStorageBytes, teamQuotas, departments } = body;

    if (!id) {
      return NextResponse.json({ error: "Missing organization id" }, { status: 400 });
    }

    const orgRef = adminDb.collection("organizations").doc(id);
    const orgSnap = await orgRef.get();

    if (!orgSnap.exists) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 });
    }

    const beforeData = orgSnap.data() || {};
    const updates: Record<string, any> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    const changedFields: { field: string; before: unknown; after: unknown }[] = [];

    if (typeof name === "string" && name.trim()) {
      updates.name = name.trim();
      changedFields.push({ field: "name", before: beforeData.name, after: name.trim() });
    }
    if (maxSeats !== undefined) {
      const val = Number(maxSeats);
      if (!Number.isFinite(val) || val < 2) {
        return NextResponse.json({ error: "maxSeats must be at least 2" }, { status: 400 });
      }
      updates.maxSeats = Math.round(val);
      changedFields.push({ field: "maxSeats", before: beforeData.maxSeats, after: updates.maxSeats });
    }
    if (maxStorageBytes !== undefined) {
      const val = Number(maxStorageBytes);
      if (!Number.isFinite(val) || val < 1024 * 1024) {
        return NextResponse.json({ error: "maxStorageBytes must be a valid positive size" }, { status: 400 });
      }
      updates.maxStorageBytes = Math.round(val);
      changedFields.push({ field: "maxStorageBytes", before: beforeData.maxStorageBytes, after: updates.maxStorageBytes });
    }
    if (teamQuotas) {
      updates.teamQuotas = teamQuotas;
      changedFields.push({ field: "teamQuotas", before: serializeForAudit(beforeData.teamQuotas), after: serializeForAudit(teamQuotas) });
    }
    if (departments) {
      updates.departments = departments;
      changedFields.push({ field: "departments", before: serializeForAudit(beforeData.departments), after: serializeForAudit(departments) });
    }

    await orgRef.update(updates);

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: id,
      targetEmail: beforeData.name || "organization",
      action: "UPDATE_ORGANIZATION",
      sourceModule: "Organizations Panel",
      changedFields,
      executionDurationMs: Date.now() - startTime,
      reason: `Updated organization properties for ${beforeData.name || id}`,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
    });

    return NextResponse.json({ success: true, message: "Organization updated successfully" });
  } catch (error: any) {
    console.error("PATCH organizations error:", error);
    return NextResponse.json({ error: error.message || "Failed to update organization" }, { status: 500 });
  }
}
