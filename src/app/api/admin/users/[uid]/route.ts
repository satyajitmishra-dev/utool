import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { redis } from "@/lib/redis";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getQuotaLimitsSettings } from "@/lib/quota/quota-server";
import { getNextUTCMidnightISO, getUTCOfToday } from "@/lib/quota/quota-utils";
import {
  getAdminContext,
  normalizeAuditLogDoc,
  normalizeUserQuota,
  serializeForAudit,
  toDateSafe,
  toISOStringSafe,
  writeAdminAuditLog,
} from "@/lib/admin/helpers";

export const dynamic = "force-dynamic";

async function safeRedisDel(key: string) {
  try {
    await redis.del(key);
  } catch (err) {
    console.warn(`[admin/users/[uid]] Redis del failed for ${key}:`, err);
  }
}

export async function GET(req: NextRequest, props: { params: Promise<{ uid: string }> }) {
  const params = await props.params;
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const { uid } = params;
    const userSnap = await adminDb.collection("users").doc(uid).get();

    if (!userSnap.exists) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const userData = userSnap.data() || {};
    const todayStr = getUTCOfToday();
    const quotaSettings = await getQuotaLimitsSettings().catch(() => null);
    const quota = normalizeUserQuota(userData, quotaSettings, todayStr);

    // Real Firebase Auth metadata
    let authInfo: {
      exists: boolean;
      emailVerified: boolean;
      disabled: boolean;
      mfaEnabled: boolean;
      lastSignInTime: string | null;
      creationTime: string | null;
      tokensValidAfterTime: string | null;
      providers: string[];
    } | null = null;
    try {
      const authRecord = await adminAuth.getUser(uid);
      authInfo = {
        exists: true,
        emailVerified: Boolean(authRecord.emailVerified),
        disabled: Boolean(authRecord.disabled),
        mfaEnabled: Boolean(authRecord.multiFactor?.enrolledFactors?.length),
        lastSignInTime: toISOStringSafe(authRecord.metadata.lastSignInTime),
        creationTime: toISOStringSafe(authRecord.metadata.creationTime),
        tokensValidAfterTime: toISOStringSafe(authRecord.tokensValidAfterTime),
        providers: authRecord.providerData.map((p) => p.providerId),
      };
    } catch (authErr: any) {
      if (authErr?.code !== "auth/user-not-found") {
        console.warn("[admin/users/[uid]] Failed to fetch Auth record:", authErr?.message);
      }
      authInfo = {
        exists: false,
        emailVerified: Boolean(userData.emailVerified),
        disabled: false,
        mfaEnabled: Boolean(userData.mfaEnabled),
        lastSignInTime: null,
        creationTime: toISOStringSafe(userData.createdAt),
        tokensValidAfterTime: null,
        providers: [],
      };
    }

    // 1. Fetch support tickets (avoid composite index errors by sorting in memory)
    let supportTickets: any[] = [];
    try {
      const ticketsSnap = await adminDb
        .collection("supportTickets")
        .where("userId", "==", uid)
        .limit(50)
        .get();
      supportTickets = ticketsSnap.docs
        .map((doc) => {
          const d = doc.data();
          return {
            id: doc.id,
            subject: d.subject || "Untitled ticket",
            category: d.category || "General",
            priority: d.priority || "Medium",
            status: d.status || "Open",
            toolSlug: d.toolSlug || null,
            createdAt: toISOStringSafe(d.createdAt),
            updatedAt: toISOStringSafe(d.updatedAt),
          };
        })
        .sort((a, b) => (toDateSafe(b.updatedAt || b.createdAt)?.getTime() || 0) - (toDateSafe(a.updatedAt || a.createdAt)?.getTime() || 0));
    } catch (e) {
      console.warn("Could not load support tickets for detailed view:", e);
    }

    // 2. Fetch real Razorpay billing_history (major units, INR default) + legacy invoices (minor units)
    let invoices: any[] = [];
    try {
      const [billingSnap, legacyInvSnap] = await Promise.all([
        adminDb.collection("billing_history").where("uid", "==", uid).limit(100).get(),
        adminDb.collection("invoices").where("userId", "==", uid).limit(100).get().catch(() => null),
      ]);

      const realBills = billingSnap.docs.map((doc) => {
        const d = doc.data();
        return {
          id: d.id || doc.id,
          source: "billing_history",
          amount: Number(d.amount) || 0, // already major units (e.g. INR rupees)
          currency: String(d.currency || "INR").toUpperCase(),
          status: d.status || "Unknown",
          planName: d.planName || d.planType || "Pro",
          paymentMethod: d.paymentMethod || "Unknown",
          receiptUrl: d.receiptUrl || null,
          createdAt: toISOStringSafe(d.createdAt),
        };
      });

      const legacyBills = legacyInvSnap
        ? legacyInvSnap.docs.map((doc) => {
            const d = doc.data();
            return {
              id: d.id || doc.id,
              source: "invoices",
              amount: (Number(d.amount) || 0) / 100, // legacy cents -> major units
              currency: String(d.currency || "USD").toUpperCase(),
              status: d.status || "Unknown",
              planName: d.planId || "Subscription",
              paymentMethod: "Razorpay",
              receiptUrl: null,
              createdAt: toISOStringSafe(d.createdAt),
            };
          })
        : [];

      const seenIds = new Set<string>();
      invoices = [...realBills, ...legacyBills]
        .filter((inv) => {
          if (seenIds.has(inv.id)) return false;
          seenIds.add(inv.id);
          return true;
        })
        .sort((a, b) => (toDateSafe(b.createdAt)?.getTime() || 0) - (toDateSafe(a.createdAt)?.getTime() || 0));
    } catch (e) {
      console.warn("Could not load billing history for detailed view:", e);
    }

    // 3. Fetch real usage events (`usage_logs` + `usage_transactions`), sorted in memory
    let usageTransactions: any[] = [];
    try {
      const [logsSnap, txsSnap] = await Promise.all([
        adminDb.collection("usage_logs").where("userId", "==", uid).limit(200).get().catch(() => null),
        adminDb.collection("usage_transactions").where("userId", "==", uid).limit(200).get().catch(() => null),
      ]);

      const logRows = logsSnap
        ? logsSnap.docs.map((doc) => {
            const d = doc.data();
            return {
              id: `log_${doc.id}`,
              source: "usage_logs",
              toolId: d.toolSlug || "unknown",
              toolName: String(d.toolSlug || "unknown")
                .replace(/-/g, " ")
                .replace(/\b\w/g, (c) => c.toUpperCase()),
              status: d.status || "success",
              executionTime: Number(d.executionTime) || 0,
              creditsUsed: 1,
              timestamp: toISOStringSafe(d.timestamp),
            };
          })
        : [];

      const txRows = txsSnap
        ? txsSnap.docs.map((doc) => {
            const d = doc.data();
            return {
              id: `tx_${doc.id}`,
              source: "usage_transactions",
              toolId: d.toolId || "unknown",
              toolName: d.toolName || String(d.toolId || "unknown").replace(/-/g, " "),
              status: d.status || "success",
              executionTime: 0,
              creditsUsed: Number(d.creditsUsed) || 1,
              timestamp: toISOStringSafe(d.timestamp),
            };
          })
        : [];

      // Prefer usage_logs when populated (more detailed); otherwise fall back to usage_transactions
      usageTransactions = (logRows.length > 0 ? logRows : txRows).sort(
        (a, b) => (toDateSafe(b.timestamp)?.getTime() || 0) - (toDateSafe(a.timestamp)?.getTime() || 0)
      );
    } catch (e) {
      console.warn("Could not load usage transactions for detailed view:", e);
    }

    // 4. Fetch admin audit logs relating to this user
    let targetAuditLogs: any[] = [];
    try {
      const auditsSnap = await adminDb
        .collection("admin_audit_logs")
        .where("targetUid", "==", uid)
        .limit(100)
        .get();
      targetAuditLogs = auditsSnap.docs
        .map((doc) => normalizeAuditLogDoc(doc.id, doc.data(), "admin"))
        .sort((a, b) => (toDateSafe(b.timestamp)?.getTime() || 0) - (toDateSafe(a.timestamp)?.getTime() || 0));
    } catch (e) {
      console.warn("Could not load audit logs for detailed view:", e);
    }

    return NextResponse.json({
      success: true,
      profile: {
        ...userData,
        uid: userData.uid || uid,
        role: userData.role || "user",
        status: userData.status || "active",
        subscriptionTier: quota.tier,
        tier: quota.tier,
        subscriptionStatus: userData.subscriptionStatus || (quota.tier === "free" ? "none" : "active"),
        emailVerified: authInfo ? authInfo.emailVerified : Boolean(userData.emailVerified),
        mfaEnabled: authInfo ? authInfo.mfaEnabled : Boolean(userData.mfaEnabled),
        quota,
        createdAt: toISOStringSafe(userData.createdAt),
        updatedAt: toISOStringSafe(userData.updatedAt),
        lastActiveAt: toISOStringSafe(userData.lastActiveAt),
      },
      authInfo,
      supportTickets,
      invoices,
      usageTransactions,
      auditLogs: targetAuditLogs,
    });
  } catch (error: any) {
    console.error("GET user detail error:", error);
    return NextResponse.json({ error: "Failed to fetch user details" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, props: { params: Promise<{ uid: string }> }) {
  const params = await props.params;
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
      return NextResponse.json({ error: "Permission Denied: Write access required." }, { status: 403 });
    }

    const { uid } = params;
    const body = await req.json();
    const { version, action, reason = "Manual update via User Drawer", ...updates } = body;

    const userRef = adminDb.collection("users").doc(uid);
    const ipAddress = req.headers.get("x-forwarded-for") || "server";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Special action: Real Firebase Auth session token revocation
    if (action === "force_logout") {
      const userSnap = await userRef.get();
      if (!userSnap.exists) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      const userData = userSnap.data() || {};
      let revokedAuth = false;
      try {
        await adminAuth.revokeRefreshTokens(uid);
        revokedAuth = true;
      } catch (authErr: any) {
        if (authErr?.code !== "auth/user-not-found") {
          throw authErr;
        }
      }
      await safeRedisDel(`user:tier:${uid}`);
      const revokedAt = new Date().toISOString();
      await userRef.update({
        lastTokensRevokedAt: revokedAt,
        updatedAt: FieldValue.serverTimestamp(),
        lastUpdatedBy: user.email || user.uid,
      });

      await writeAdminAuditLog({
        correlationId,
        requestId,
        adminUid: user.uid,
        adminEmail: user.email || "unknown",
        targetUid: uid,
        targetEmail: userData.email || undefined,
        action: "FORCE_LOGOUT_USER",
        sourceModule: "User Drawer",
        changedFields: [{ field: "tokensValidAfterTime", before: null, after: revokedAt }],
        executionDurationMs: Date.now() - startTime,
        reason: reason || "Admin revoked all active refresh tokens",
        ipAddress,
        userAgent,
      });

      return NextResponse.json({
        success: true,
        revokedAuth,
        tokensValidAfterTime: revokedAt,
        message: revokedAuth
          ? "All Firebase Auth refresh tokens revoked for this user."
          : "User had no Firebase Auth account; recorded revocation timestamp.",
      });
    }

    // Special action: Reset user's daily quota balances immediately
    if (action === "reset_quota") {
      const userSnap = await userRef.get();
      if (!userSnap.exists) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      const userData = userSnap.data() || {};
      const todayStr = getUTCOfToday();
      const updatedBalances = { ...(userData.quotaBalances || {}) };
      for (const k of Object.keys(updatedBalances)) {
        updatedBalances[k] = {
          ...updatedBalances[k],
          used: 0,
          resetAt: getNextUTCMidnightISO(),
        };
      }
      await userRef.update({
        quotaBalances: updatedBalances,
        dailyUsage: 0,
        dailyUsageCount: 0,
        lastUsageDate: todayStr,
        dailyUsageDate: todayStr,
        resetAt: Timestamp.fromDate(new Date(getNextUTCMidnightISO())),
        updatedAt: FieldValue.serverTimestamp(),
        lastUpdatedBy: user.email || user.uid,
      });
      await safeRedisDel(`user:usage:${uid}`);

      await writeAdminAuditLog({
        correlationId,
        requestId,
        adminUid: user.uid,
        adminEmail: user.email || "unknown",
        targetUid: uid,
        targetEmail: userData.email || undefined,
        action: "RESET_USER_QUOTA",
        sourceModule: "User Drawer",
        changedFields: [{ field: "dailyUsage", before: userData.dailyUsage ?? userData.dailyUsageCount ?? 0, after: 0 }],
        executionDurationMs: Date.now() - startTime,
        reason: reason || "Admin reset user daily quota",
        ipAddress,
        userAgent,
      });

      return NextResponse.json({ success: true, message: "Daily quota balances reset to 0." });
    }

    let finalResult: any = null;
    let conflictError = false;

    await adminDb.runTransaction(async (transaction) => {
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists) {
        throw new Error("User document does not exist");
      }

      const userData = userSnap.data() || {};
      const currentVersion = Number(userData.version) || 1;
      const lastUpdatedBy = userData.lastUpdatedBy || "system";

      if (version !== undefined && version !== currentVersion) {
        conflictError = true;
        finalResult = {
          error: "CONFLICT",
          message: "Another administrator has updated this user record since you loaded it.",
          lastUpdatedBy,
          currentVersion,
        };
        return;
      }

      const { permissions } = adminCtx;
      if (updates.role !== undefined && updates.role !== userData.role) {
        if (!permissions.super_admin) {
          throw new Error("Permission Denied: Only Super Admin and Owner can change user roles.");
        }
      }
      if (updates.subscriptionTier !== undefined && updates.subscriptionTier !== userData.subscriptionTier) {
        if (!permissions.finance && !permissions.admin) {
          throw new Error("Permission Denied: Only Finance and Admins can override subscriptions.");
        }
      }

      const cleanedUpdates: Record<string, any> = {};
      const fields = [
        "displayName",
        "status",
        "role",
        "subscriptionTier",
        "subscriptionStatus",
        "credits",
        "maxDailyAICredits",
        "maxMonthlyCredits",
        "maxStorageBytes",
        "maxConcurrentJobs",
        "maxTeamSeats",
        "tags",
        "featureFlags",
        "internalNotes",
        "warningCount",
      ];

      for (const field of fields) {
        if (updates[field] !== undefined) {
          cleanedUpdates[field] = updates[field];
        }
      }

      // Sync live quotaBalances when quota limits are edited
      const nextBalances = { ...(userData.quotaBalances || {}) };
      let touchedBalances = false;
      const updateBalanceLimit = (key: string, val: number | "unlimited") => {
        nextBalances[key] = {
          ...(nextBalances[key] || { used: 0, resetAt: getNextUTCMidnightISO() }),
          limit: val,
          unlimited: val === "unlimited",
        };
        touchedBalances = true;
      };

      if (updates.maxDailyUses !== undefined) {
        const val = updates.maxDailyUses === "unlimited" ? "unlimited" : Math.max(0, Number(updates.maxDailyUses) || 0);
        updateBalanceLimit("daily_uses", val);
        cleanedUpdates.dailyLimit = val;
        cleanedUpdates.unlimited = val === "unlimited";
      }
      if (updates.maxDailyAICredits !== undefined) {
        const val = updates.maxDailyAICredits === "unlimited" ? "unlimited" : Math.max(0, Number(updates.maxDailyAICredits) || 0);
        updateBalanceLimit("ai_credits", val);
      }
      if (updates.maxStorageBytes !== undefined) {
        const val = updates.maxStorageBytes === "unlimited" ? "unlimited" : Math.max(0, Number(updates.maxStorageBytes) || 0);
        updateBalanceLimit("storage_bytes", val);
      }
      if (updates.maxApiCalls !== undefined) {
        const val = updates.maxApiCalls === "unlimited" ? "unlimited" : Math.max(0, Number(updates.maxApiCalls) || 0);
        updateBalanceLimit("api_calls", val);
      }
      if (touchedBalances) {
        cleanedUpdates.quotaBalances = nextBalances;
      }

      if (cleanedUpdates.subscriptionTier !== undefined) {
        cleanedUpdates.tier = cleanedUpdates.subscriptionTier;
      }

      cleanedUpdates.updatedAt = FieldValue.serverTimestamp();
      cleanedUpdates.version = currentVersion + 1;
      cleanedUpdates.lastUpdatedBy = user.email || user.uid;

      transaction.update(userRef, cleanedUpdates);

      const changedFields = Object.keys(cleanedUpdates)
        .filter((k) => k !== "updatedAt" && k !== "version" && k !== "lastUpdatedBy")
        .map((k) => ({
          field: k,
          before: serializeForAudit(userData[k]),
          after: serializeForAudit(cleanedUpdates[k]),
        }));

      const auditRef = adminDb.collection("admin_audit_logs").doc();
      transaction.set(auditRef, {
        id: auditRef.id,
        correlationId,
        requestId,
        adminUid: user.uid,
        adminEmail: user.email || "unknown",
        targetUid: uid,
        targetEmail: userData.email || null,
        action: "UPDATE_USER_PROFILE",
        sourceModule: "User Drawer",
        changedFields,
        executionDurationMs: Date.now() - startTime,
        status: "success",
        reason,
        ipAddress,
        userAgent,
        timestamp: FieldValue.serverTimestamp(),
      });

      finalResult = { success: true, newVersion: cleanedUpdates.version };
    });

    if (conflictError) {
      return NextResponse.json(finalResult, { status: 409 });
    }

    if (updates.subscriptionTier !== undefined) {
      await safeRedisDel(`user:tier:${uid}`);
    }

    return NextResponse.json(finalResult);
  } catch (error: any) {
    console.error("PATCH user details error:", error);
    return NextResponse.json({ error: error.message || "Failed to update user" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, props: { params: Promise<{ uid: string }> }) {
  const params = await props.params;
  const startTime = Date.now();
  const requestId = `req_${Math.random().toString(36).substring(2, 10)}`;
  const correlationId = `corr_${Math.random().toString(36).substring(2, 10)}`;

  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.canWrite || !adminCtx.permissions.super_admin) {
      return NextResponse.json({ error: "Permission Denied: Super Admin role required to delete accounts." }, { status: 403 });
    }

    const { uid } = params;
    const userRef = adminDb.collection("users").doc(uid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const userData = userSnap.data() || {};

    await userRef.delete();
    await safeRedisDel(`user:tier:${uid}`);
    await safeRedisDel(`user:usage:${uid}`);

    try {
      await adminAuth.deleteUser(uid);
    } catch (authErr: any) {
      if (authErr?.code !== "auth/user-not-found") {
        console.warn(`[admin/users/[uid]] Failed to delete Auth user ${uid}:`, authErr?.message);
      }
    }

    await writeAdminAuditLog({
      correlationId,
      requestId,
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: uid,
      targetEmail: userData.email || undefined,
      action: "DELETE_USER",
      sourceModule: "User Drawer",
      changedFields: [{ field: "account", before: "active", after: "deleted" }],
      executionDurationMs: Date.now() - startTime,
      reason: "Manual deletion requested by admin.",
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
    });

    return NextResponse.json({ success: true, message: "User deleted successfully" });
  } catch (error: any) {
    console.error("DELETE user error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete user" }, { status: 500 });
  }
}
