import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { redis, getRateLimiter } from "@/lib/redis";
import { Timestamp, FieldValue } from "firebase-admin/firestore";
import { getQuotaLimitsSettings } from "@/lib/quota/quota-server";
import { DEFAULT_LIMITS } from "@/lib/quota/quota-constants";
import { getUTCOfToday, getNextUTCMidnightISO } from "@/lib/quota/quota-utils";
import { QuotaResourceType, QuotaTier } from "@/lib/quota/quota-types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { toolSlug, success, executionTime, idempotencyKey, guestId, errorMessage } = body;

    if (!toolSlug || !idempotencyKey) {
      return NextResponse.json({ error: "Missing required parameters (toolSlug, idempotencyKey)" }, { status: 400 });
    }

    const user = await getAuthUser();
    const settings = await getQuotaLimitsSettings();
    const ip = req.headers.get("x-forwarded-for") || (req as any).ip || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";
    const now = new Date();
    const todayStr = getUTCOfToday();

    // 1. GUEST ENFORCEMENT & LOGGING
    if (!user) {
      const activeId = guestId || "anon_guest";
      const ratelimiter = getRateLimiter("free");
      const rateLimitResult = await ratelimiter.limit(`quota_consume:guest:${activeId}`);
      if (!rateLimitResult.success) {
        return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
      }

      // Query guest logs (simple single-property query, no composite index needed)
      const guestLogsQuery = await adminDb
        .collection("usage_logs")
        .where("userId", "==", activeId)
        .get();

      const existingDoc = guestLogsQuery.docs.find(doc => doc.data().idempotencyKey === idempotencyKey);
      if (existingDoc) {
        return NextResponse.json({ success: true, remaining: 1, message: "Idempotency trigger" });
      }

      // Query successful guest usages today in-memory
      const startOfToday = new Date(new Date().setUTCHours(0, 0, 0, 0));
      const guestUsageCount = guestLogsQuery.docs.filter(doc => {
        const data = doc.data();
        const timestamp = data.timestamp ? (data.timestamp.toDate ? data.timestamp.toDate() : new Date(data.timestamp)) : new Date();
        return data.status === "success" && timestamp >= startOfToday;
      }).length;
      
      const guestLimit = settings.limits.guest.daily_uses === "unlimited" ? 2 : (settings.limits.guest.daily_uses ?? 2);

      if (success && guestUsageCount >= guestLimit) {
        return NextResponse.json({ error: "Guest quota exceeded" }, { status: 403 });
      }

      const remaining = success ? Math.max(0, guestLimit - guestUsageCount - 1) : Math.max(0, guestLimit - guestUsageCount);

      // Write Log
      const logRef = adminDb.collection("usage_logs").doc();
      const logData = {
        userId: activeId,
        email: null,
        tier: "guest" as QuotaTier,
        toolSlug,
        timestamp: FieldValue.serverTimestamp(),
        status: success ? "success" : "failed",
        errorMessage: errorMessage || null,
        executionTime: executionTime || 0,
        ip,
        userAgent,
        remainingQuota: remaining,
        idempotencyKey,
      };
      await logRef.set(logData);

      // Run analytics aggregates if successful or failed
      await updateAggregates("guest", toolSlug, success, executionTime || 0, activeId, "daily_uses", 1);

      return NextResponse.json({ success: true, remaining, balance: null });
    }

    // 2. AUTHENTICATED USER ENFORCEMENT & LOGGING
    const uid = user.uid;
    const email = user.email || null;

    if (settings.maintenanceMode) {
      return NextResponse.json({ error: "Maintenance mode active" }, { status: 503 });
    }

    // Rate limiter based on user's tier
    const userRef = adminDb.collection("users").doc(uid);
    const userSnap = await userRef.get();
    const userData = userSnap.data() || {};
    const rawTier = userData.tier || userData.subscriptionTier || "free";
    const tier: QuotaTier = (rawTier === "pro" || rawTier === "enterprise" || rawTier === "developer" || rawTier === "vip" || rawTier === "beta" || rawTier === "lifetime")
      ? rawTier as QuotaTier
      : "free";

    try {
      const ratelimiter = getRateLimiter(tier === "pro" || tier === "enterprise" ? "pro" : "free");
      const rateLimitResult = await ratelimiter.limit(`quota_consume:${uid}`);
      if (!rateLimitResult.success) {
        return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
      }
    } catch (rlErr) {
      console.warn("[Quota Consume API] Rate limiter unavailable:", rlErr);
    }

    // Check idempotency
    const existingLogQuery = await adminDb
      .collection("usage_logs")
      .where("idempotencyKey", "==", idempotencyKey)
      .where("userId", "==", uid)
      .limit(1)
      .get();

    if (!existingLogQuery.empty) {
      const existingDoc = existingLogQuery.docs[0].data();
      return NextResponse.json({
        success: true,
        remaining: existingDoc.remainingQuota,
        balance: userData.quotaBalances || {},
      });
    }

    // Calculate cost
    const toolCost = settings.toolCosts[toolSlug] || { resource: "daily_uses", cost: 1 };
    const targetResource = toolCost.resource;
    const cost = typeof body.customCost === "number" ? body.customCost : toolCost.cost;

    let transactionResult = null;

    // Perform database transaction to check and decrement
    await adminDb.runTransaction(async (transaction) => {
      const freshSnap = await transaction.get(userRef);
      if (!freshSnap.exists) {
        throw new Error("User document does not exist");
      }

      const freshData = freshSnap.data() || {};
      const balances = freshData.quotaBalances || {};
      const tierLimits = settings.limits[tier];

      // Reconcile reset (also honor admin manualResetTime)
      const dbResetAt = freshData.resetAt?.toDate ? (freshData.resetAt as Timestamp).toDate() : null;
      const manualResetMs = settings.manualResetTime ? new Date(settings.manualResetTime).getTime() : 0;
      const userUpdatedMs = freshData.updatedAt?.toDate
        ? (freshData.updatedAt as Timestamp).toDate().getTime()
        : freshData.updatedAt
        ? new Date(freshData.updatedAt).getTime()
        : 0;
      let mustReset = false;
      if (!dbResetAt || dbResetAt < now || freshData.lastUsageDate !== todayStr || (manualResetMs > 0 && userUpdatedMs < manualResetMs)) {
        mustReset = true;
      }

      // Rebuild balances map
      const updatedBalances = { ...balances };
      for (const resKey of Object.keys(DEFAULT_LIMITS.free)) {
        const resource = resKey as QuotaResourceType;
        const limitVal = tierLimits[resource] ?? 0;
        const isUnlimited = limitVal === "unlimited";

        if (!updatedBalances[resource]) {
          updatedBalances[resource] = {
            used: 0,
            limit: limitVal,
            unlimited: isUnlimited,
            resetAt: getNextUTCMidnightISO(),
          };
        } else {
          updatedBalances[resource].limit = limitVal;
          updatedBalances[resource].unlimited = isUnlimited;
        }

        if (mustReset && (resource === "daily_uses" || resource === "api_calls")) {
          updatedBalances[resource].used = 0;
          updatedBalances[resource].resetAt = getNextUTCMidnightISO();
        }
      }

      // Check balance availability
      const targetBalance = updatedBalances[targetResource];
      const isUnlimited = targetBalance.unlimited || targetBalance.limit === "unlimited" || settings.quotaDisabled;

      if (!isUnlimited) {
        const remaining = Number(targetBalance.limit) - targetBalance.used;
        if (success && remaining < cost) {
          throw new Error("QUOTA_EXCEEDED");
        }
      }

      // Deduct only on successful execution
      if (success && !isUnlimited) {
        targetBalance.used = targetBalance.used + cost;
      }

      const userUpdates: Record<string, any> = {
        quotaBalances: updatedBalances,
        lastActiveAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      };

      if (success) {
        userUpdates.totalUsage = FieldValue.increment(1);
        userUpdates.totalLifetimeUsage = FieldValue.increment(1);
        userUpdates.dailyUsage = mustReset ? 1 : FieldValue.increment(1);
        userUpdates.dailyUsageCount = mustReset ? 1 : FieldValue.increment(1);
        userUpdates.lastUsageDate = todayStr;
        userUpdates.dailyUsageDate = todayStr;
        userUpdates.lastUsedTool = toolSlug;
        userUpdates[`toolUsageCounts.${toolSlug}`] = FieldValue.increment(1);
      }

      if (mustReset) {
        userUpdates.resetAt = Timestamp.fromDate(new Date(getNextUTCMidnightISO()));
      }

      transaction.update(userRef, userUpdates);

      transactionResult = {
        balances: updatedBalances,
        remaining: isUnlimited ? "unlimited" : Number(targetBalance.limit) - targetBalance.used,
      };
    });

    const finalBalances = (transactionResult as any).balances;
    const finalRemaining = (transactionResult as any).remaining;

    // Log the transaction
    const logRef = adminDb.collection("usage_logs").doc();
    await logRef.set({
      userId: uid,
      email,
      tier,
      toolSlug,
      timestamp: FieldValue.serverTimestamp(),
      status: success ? "success" : "failed",
      errorMessage: errorMessage || null,
      executionTime: executionTime || 0,
      ip,
      userAgent,
      remainingQuota: finalRemaining,
      idempotencyKey,
    });

    // Mirror to legacy logs collection if exists
    try {
      await adminDb.collection("usage_transactions").add({
        userId: uid,
        toolId: toolSlug,
        toolName: toolSlug,
        status: success ? "success" : "failed",
        creditsUsed: cost,
        timestamp: now,
      });
    } catch (_) {}

    // Update real-time analytics aggregation collections
    await updateAggregates(tier, toolSlug, success, executionTime || 0, uid, targetResource, cost);

    return NextResponse.json({
      success: true,
      remaining: finalRemaining,
      balance: finalBalances,
    });
  } catch (error: any) {
    if (error.message === "QUOTA_EXCEEDED") {
      return NextResponse.json({ error: "Usage quota exceeded" }, { status: 403 });
    }
    console.error("[Quota Consume API] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Aggregation helper
async function updateAggregates(
  tier: string,
  toolSlug: string,
  success: boolean,
  executionTime: number,
  userId: string,
  resource: QuotaResourceType = "daily_uses",
  cost: number = 1
) {
  try {
    const todayStr = getUTCOfToday();
    const now = new Date();

    // Determine week string (e.g. 2026-W27)
    const currentJan1 = new Date(now.getFullYear(), 0, 1);
    const dayNr = Math.ceil((now.getTime() - currentJan1.getTime()) / (24 * 60 * 60 * 1000));
    const weekNr = Math.ceil((dayNr + currentJan1.getDay()) / 7);
    const weekStr = `${now.getFullYear()}-W${String(weekNr).padStart(2, "0")}`;

    // Determine month string (e.g. 2026-07)
    const monthStr = todayStr.substring(0, 7);

    // Batch updates to make it atomic
    const batch = adminDb.batch();

    // 1. Daily Aggregates
    const dailyRef = adminDb.collection("analytics_daily").doc(todayStr);
    batch.set(
      dailyRef,
      {
        date: todayStr,
        totalExecutions: FieldValue.increment(1),
        failedExecutions: FieldValue.increment(success ? 0 : 1),
        creditsUsed: FieldValue.increment(success ? cost : 0),
        aiCreditsUsed: FieldValue.increment(success && resource === "ai_credits" ? cost : 0),
        aiRequests: FieldValue.increment(resource === "ai_credits" ? 1 : 0),
        [`tierUsage.${tier}`]: FieldValue.increment(1),
        [`toolUsage.${toolSlug}`]: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // 2. Weekly Aggregates
    const weeklyRef = adminDb.collection("analytics_weekly").doc(weekStr);
    batch.set(
      weeklyRef,
      {
        week: weekStr,
        totalExecutions: FieldValue.increment(1),
        failedExecutions: FieldValue.increment(success ? 0 : 1),
        [`tierUsage.${tier}`]: FieldValue.increment(1),
        [`toolUsage.${toolSlug}`]: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // 3. Monthly Aggregates
    const monthlyRef = adminDb.collection("analytics_monthly").doc(monthStr);
    batch.set(
      monthlyRef,
      {
        month: monthStr,
        totalExecutions: FieldValue.increment(1),
        failedExecutions: FieldValue.increment(success ? 0 : 1),
        [`tierUsage.${tier}`]: FieldValue.increment(1),
        [`toolUsage.${toolSlug}`]: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // 4. Tool Statistics
    const toolStatsRef = adminDb.collection("tool_statistics").doc(toolSlug);
    batch.set(
      toolStatsRef,
      {
        toolSlug,
        totalExecutions: FieldValue.increment(1),
        successCount: FieldValue.increment(success ? 1 : 0),
        failCount: FieldValue.increment(success ? 0 : 1),
        totalExecutionTime: FieldValue.increment(executionTime),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();
  } catch (err) {
    console.error("[Quota Aggregates] Failed to update aggregation records:", err);
  }
}
