import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { redis } from "@/lib/redis";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getQuotaLimitsSettings } from "@/lib/quota/quota-server";
import { getNextUTCMidnightISO, getUTCOfToday } from "@/lib/quota/quota-utils";
import {
  getAdminContext,
  isQuotaExceededError,
  normalizeUserQuota,
  toISOStringSafe,
  writeAdminAuditLog,
} from "@/lib/admin/helpers";

export const dynamic = "force-dynamic";

async function safeRedisDel(key: string) {
  try {
    await redis.del(key);
  } catch (err) {
    console.warn(`[admin/users] Redis del failed for ${key}:`, err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const url = new URL(req.url);
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20", 10) || 20));
    const lastId = url.searchParams.get("lastId") || "";
    const search = url.searchParams.get("search") || "";
    const roleFilter = url.searchParams.get("role") || "";
    const statusFilter = url.searchParams.get("status") || "";
    const tierFilter = url.searchParams.get("subscriptionTier") || "";
    const sortBy = url.searchParams.get("sortBy") || "createdAt";
    const sortOrder = url.searchParams.get("sortOrder") === "asc" ? "asc" : "desc";

    const todayStr = getUTCOfToday();
    let quotaSettings = null;
    try {
      quotaSettings = await getQuotaLimitsSettings();
    } catch {
      // Safe fallback to defaults inside normalizeUserQuota
    }

    let query: FirebaseFirestore.Query = adminDb.collection("users");
    if (roleFilter) query = query.where("role", "==", roleFilter);
    if (statusFilter) query = query.where("status", "==", statusFilter);
    if (tierFilter) query = query.where("subscriptionTier", "==", tierFilter);

    const SCAN_LIMIT = 1000;
    const [countSnap, snapshot] = await Promise.all([
      adminDb
        .collection("users")
        .count()
        .get()
        .catch(() => null),
      query.limit(SCAN_LIMIT).get(),
    ]);

    const exactPlatformUsers = countSnap ? countSnap.data().count : snapshot.size;

    let users = snapshot.docs.map((doc) => {
      const data = doc.data();
      const quota = normalizeUserQuota(data, quotaSettings, todayStr);
      return {
        ...data,
        uid: data.uid || doc.id,
        role: data.role || "user",
        status: data.status || "active",
        subscriptionTier: quota.tier,
        tier: quota.tier,
        subscriptionStatus: data.subscriptionStatus || (quota.tier === "free" ? "none" : "active"),
        dailyUsageCount: quota.dailyUsesUsed,
        dailyUsage: quota.dailyUsesUsed,
        totalUsage: quota.totalUses,
        storageUsedBytes: quota.storageUsedBytes,
        maxStorageBytes: quota.storageLimitBytes === "unlimited" ? null : quota.storageLimitBytes,
        maxDailyAICredits: quota.aiCreditsLimit === "unlimited" ? null : quota.aiCreditsLimit,
        quota,
        createdAt: toISOStringSafe(data.createdAt),
        updatedAt: toISOStringSafe(data.updatedAt),
        lastActiveAt: toISOStringSafe(data.lastActiveAt),
      };
    });

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      users = users.filter(
        (u: any) =>
          (u.email || "").toLowerCase().includes(q) ||
          (u.displayName || "").toLowerCase().includes(q) ||
          (u.name || "").toLowerCase().includes(q) ||
          (u.uid || "").toLowerCase().includes(q)
      );
    }

    // Proper type-aware sorting (date / number / string)
    const dir = sortOrder === "asc" ? 1 : -1;
    users.sort((a: any, b: any) => {
      if (sortBy === "createdAt" || sortBy === "updatedAt" || sortBy === "lastActiveAt") {
        const tA = a[sortBy] ? new Date(a[sortBy]).getTime() : 0;
        const tB = b[sortBy] ? new Date(b[sortBy]).getTime() : 0;
        return (tA - tB) * dir;
      }
      if (sortBy === "credits") {
        const nA = Number(a.credits) || 0;
        const nB = Number(b.credits) || 0;
        return (nA - nB) * dir;
      }
      if (sortBy === "dailyUses") {
        return (a.quota.dailyUsesUsed - b.quota.dailyUsesUsed) * dir;
      }
      if (sortBy === "totalUses") {
        return (a.quota.totalUses - b.quota.totalUses) * dir;
      }
      if (sortBy === "storageUsedBytes") {
        return (a.quota.storageUsedBytes - b.quota.storageUsedBytes) * dir;
      }
      const sA = String(a[sortBy] || a.name || a.email || "").toLowerCase();
      const sB = String(b[sortBy] || b.name || b.email || "").toLowerCase();
      return sA.localeCompare(sB) * dir;
    });

    const filteredTotal = users.length;
    let sliceStart = 0;
    if (lastId) {
      const idx = users.findIndex((u: any) => u.uid === lastId);
      if (idx !== -1) sliceStart = idx + 1;
    }

    const paginatedUsers = users.slice(sliceStart, sliceStart + limit);
    const hasMore = sliceStart + limit < filteredTotal;
    const nextLastId = hasMore && paginatedUsers.length > 0 ? paginatedUsers[paginatedUsers.length - 1].uid : "";

    return NextResponse.json({
      success: true,
      users: paginatedUsers,
      total: filteredTotal,
      exactPlatformUsers,
      truncated: !roleFilter && !statusFilter && !tierFilter && exactPlatformUsers > snapshot.size,
      nextLastId,
    });
  } catch (error: any) {
    console.error("GET users error:", error);
    const quotaHit = isQuotaExceededError(error);
    return NextResponse.json(
      {
        error: quotaHit
          ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED)."
          : "Failed to fetch users",
      },
      { status: quotaHit ? 429 : 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const requestId = `req_${Math.random().toString(36).substring(2, 10)}`;
  const correlationId = `corr_${Math.random().toString(36).substring(2, 10)}`;

  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized || !adminCtx.canWrite) {
      return NextResponse.json(
        { error: "Permission Denied: Write access required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { userIds, action, payload, reason = "Bulk operation via Admin Panel" } = body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ error: "Missing or invalid userIds" }, { status: 400 });
    }
    if (!action || typeof action !== "string") {
      return NextResponse.json({ error: "Missing action" }, { status: 400 });
    }

    const { permissions } = adminCtx;
    if (action === "delete" && !permissions.super_admin) {
      return NextResponse.json({ error: "Permission Denied: Only Owners and Super Admins can delete users." }, { status: 403 });
    }
    if ((action === "upgrade" || action === "downgrade") && !permissions.finance && !permissions.admin) {
      return NextResponse.json({ error: "Permission Denied: Only Finance and Admins can modify subscriptions." }, { status: 403 });
    }
    if ((action === "grant_credits" || action === "reset_quota") && !permissions.support && !permissions.admin) {
      return NextResponse.json({ error: "Permission Denied: Only Support and Admins can modify quotas/credits." }, { status: 403 });
    }

    let addCredits = 0;
    if (action === "grant_credits") {
      addCredits = parseInt(String(payload?.credits ?? ""), 10);
      if (!Number.isFinite(addCredits) || addCredits <= 0) {
        return NextResponse.json({ error: "Credits amount must be a positive integer." }, { status: 400 });
      }
    }

    const results = {
      successCount: 0,
      failureCount: 0,
      errors: [] as { userId: string; error: string }[],
      retriableIds: [] as string[],
    };

    const userAgent = req.headers.get("user-agent") || "unknown";
    const ipAddress = req.headers.get("x-forwarded-for") || "server";
    const todayStr = getUTCOfToday();
    const quotaSettings = await getQuotaLimitsSettings().catch(() => null);

    for (const targetUid of userIds) {
      try {
        const userRef = adminDb.collection("users").doc(targetUid);
        const userSnap = await userRef.get();

        if (!userSnap.exists) {
          results.failureCount++;
          results.errors.push({ userId: targetUid, error: "User not found" });
          results.retriableIds.push(targetUid);
          continue;
        }

        const userData = userSnap.data() || {};
        const afterValues: Record<string, any> = {};
        const changedFields: { field: string; before: unknown; after: unknown }[] = [];

        if (action === "suspend") {
          afterValues.status = "suspended";
          changedFields.push({ field: "status", before: userData.status || "active", after: "suspended" });
        } else if (action === "unsuspend") {
          afterValues.status = "active";
          changedFields.push({ field: "status", before: userData.status || "active", after: "active" });
        } else if (action === "upgrade") {
          const targetTier = payload?.tier === "enterprise" ? "enterprise" : "pro";
          afterValues.subscriptionTier = targetTier;
          afterValues.tier = targetTier;
          afterValues.subscriptionStatus = "active";
          changedFields.push({
            field: "subscriptionTier",
            before: userData.subscriptionTier || userData.tier || "free",
            after: targetTier,
          });
          await safeRedisDel(`user:tier:${targetUid}`);
        } else if (action === "downgrade") {
          afterValues.subscriptionTier = "free";
          afterValues.tier = "free";
          afterValues.subscriptionStatus = "none";
          changedFields.push({
            field: "subscriptionTier",
            before: userData.subscriptionTier || userData.tier || "free",
            after: "free",
          });
          await safeRedisDel(`user:tier:${targetUid}`);
        } else if (action === "grant_credits") {
          const prevCredits = Number(userData.credits) || 0;
          const nextCredits = prevCredits + addCredits;
          afterValues.credits = nextCredits;
          changedFields.push({ field: "credits", before: prevCredits, after: nextCredits });

          const currentBalances = { ...(userData.quotaBalances || {}) };
          const aiBal = currentBalances.ai_credits;
          if (aiBal && aiBal.limit !== "unlimited") {
            const oldLimit = Number(aiBal.limit) || 0;
            const newLimit = oldLimit + addCredits;
            currentBalances.ai_credits = { ...aiBal, limit: newLimit };
            afterValues.quotaBalances = currentBalances;
            changedFields.push({ field: "quotaBalances.ai_credits.limit", before: oldLimit, after: newLimit });
          }
        } else if (action === "reset_quota") {
          const prevUsed = userData.dailyUsage ?? userData.dailyUsageCount ?? 0;
          const updatedBalances = { ...(userData.quotaBalances || {}) };
          for (const key of Object.keys(updatedBalances)) {
            updatedBalances[key] = {
              ...updatedBalances[key],
              used: 0,
              resetAt: getNextUTCMidnightISO(),
            };
          }
          if (quotaSettings) {
            const normalized = normalizeUserQuota(userData, quotaSettings, todayStr);
            if (!updatedBalances.daily_uses) {
              updatedBalances.daily_uses = {
                used: 0,
                limit: normalized.dailyUsesLimit,
                unlimited: normalized.dailyUsesLimit === "unlimited",
                resetAt: getNextUTCMidnightISO(),
              };
            }
          }
          afterValues.quotaBalances = updatedBalances;
          afterValues.dailyUsage = 0;
          afterValues.dailyUsageCount = 0;
          afterValues.lastUsageDate = todayStr;
          afterValues.dailyUsageDate = todayStr;
          afterValues.resetAt = Timestamp.fromDate(new Date(getNextUTCMidnightISO()));
          changedFields.push({ field: "dailyUsage", before: prevUsed, after: 0 });
          await safeRedisDel(`user:usage:${targetUid}`);
        } else if (action === "assign_tags") {
          const tagsToAdd = Array.isArray(payload?.tags) ? payload.tags : [];
          const prevTags = Array.isArray(userData.tags) ? userData.tags : [];
          const mergedTags = Array.from(new Set([...prevTags, ...tagsToAdd]));
          afterValues.tags = mergedTags;
          changedFields.push({ field: "tags", before: prevTags, after: mergedTags });
        } else if (action === "toggle_features") {
          const flags = payload?.flags || {};
          const prevFlags = userData.featureFlags || {};
          const mergedFlags = { ...prevFlags, ...flags };
          afterValues.featureFlags = mergedFlags;
          changedFields.push({ field: "featureFlags", before: prevFlags, after: mergedFlags });
        } else if (action === "delete") {
          await userRef.delete();
          await safeRedisDel(`user:tier:${targetUid}`);
          await safeRedisDel(`user:usage:${targetUid}`);
          try {
            await adminAuth.deleteUser(targetUid);
          } catch (authErr: any) {
            if (authErr?.code !== "auth/user-not-found") {
              console.warn(`[admin/users] Could not delete Auth user ${targetUid}:`, authErr?.message);
            }
          }
          results.successCount++;

          await writeAdminAuditLog({
            correlationId,
            requestId,
            adminUid: user.uid,
            adminEmail: user.email || "unknown",
            targetUid,
            targetEmail: userData.email || undefined,
            action: "DELETE_USER",
            sourceModule: "Bulk Table",
            changedFields: [{ field: "account", before: "exists", after: "deleted" }],
            executionDurationMs: Date.now() - startTime,
            reason,
            ipAddress,
            userAgent,
          });
          continue;
        } else {
          results.failureCount++;
          results.errors.push({ userId: targetUid, error: `Unsupported action: ${action}` });
          continue;
        }

        afterValues.updatedAt = FieldValue.serverTimestamp();
        afterValues.version = FieldValue.increment(1);
        afterValues.lastUpdatedBy = user.email || user.uid;

        await userRef.update(afterValues);
        results.successCount++;

        await writeAdminAuditLog({
          correlationId,
          requestId,
          adminUid: user.uid,
          adminEmail: user.email || "unknown",
          targetUid,
          targetEmail: userData.email || undefined,
          action: `BULK_${action.toUpperCase()}`,
          sourceModule: "Bulk Table",
          changedFields,
          executionDurationMs: Date.now() - startTime,
          reason,
          ipAddress,
          userAgent,
        });
      } catch (userErr: any) {
        results.failureCount++;
        results.errors.push({ userId: targetUid, error: userErr.message || "Failed to update user" });
        results.retriableIds.push(targetUid);
      }
    }

    return NextResponse.json({
      success: true,
      correlationId,
      results,
    });
  } catch (error: any) {
    console.error("Bulk operations failed:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
