import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { redis, getRateLimiter } from "@/lib/redis";
import { Timestamp } from "firebase-admin/firestore";
import { DEFAULT_LIMITS, DEFAULT_TOOL_COSTS } from "@/lib/quota/quota-constants";
import { getNextUTCMidnightISO, getUTCOfToday } from "@/lib/quota/quota-utils";
import { QuotaLimitSettings, QuotaResourceType, QuotaTier } from "@/lib/quota/quota-types";

import { getQuotaLimitsSettings } from "@/lib/quota/quota-server";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    const settings = await getQuotaLimitsSettings();

    // Guest Flow (no authenticated user)
    if (!user) {
      // Rates for guests
      const ip = req.headers.get("x-forwarded-for") || "guest";
      const ratelimiter = getRateLimiter("free");
      const rateLimitResult = await ratelimiter.limit(`quota_get:guest:${ip}`);
      if (!rateLimitResult.success) {
        return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
      }

      // Construct Guest response
      const guestLimits = settings.limits.guest;
      const balances: any = {};
      
      for (const resKey of Object.keys(DEFAULT_LIMITS.free)) {
        const limitVal = guestLimits[resKey as QuotaResourceType] ?? 0;
        balances[resKey] = {
          used: 0,
          limit: limitVal,
          unlimited: limitVal === "unlimited",
          resetAt: getNextUTCMidnightISO(),
        };
      }

      return NextResponse.json({
        balances,
        tier: "guest" as QuotaTier,
        maintenanceMode: settings.maintenanceMode,
        quotaDisabled: settings.quotaDisabled,
        toolCosts: settings.toolCosts,
      });
    }

    // Authenticated Flow
    const uid = user.uid;
    const email = user.email || null;

    // Rate Limiting (fail open if Redis is unavailable)
    try {
      const ratelimiter = getRateLimiter("free");
      const rateLimitResult = await ratelimiter.limit(`quota_get:${uid}`);
      if (!rateLimitResult.success) {
        return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
      }
    } catch (rlErr) {
      console.warn("[Quota GET API] Rate limiter unavailable:", rlErr);
    }

    const userRef = adminDb.collection("users").doc(uid);
    let userData = (await userRef.get()).data();

    if (!userData) {
      // Create a default user profile document if it doesn't exist
      const now = new Date();
      const todayStr = getUTCOfToday();
      const defaultLimit = settings.limits.free.daily_uses === "unlimited" ? 5 : (settings.limits.free.daily_uses ?? 5);
      
      userData = {
        uid,
        email,
        subscriptionTier: "free",
        tier: "free",
        dailyUsage: 0,
        monthlyUsage: 0,
        totalUsage: 0,
        lastUsageDate: todayStr,
        dailyLimit: defaultLimit,
        resetAt: Timestamp.fromDate(new Date(getNextUTCMidnightISO())),
        unlimited: false,
        createdAt: now,
        updatedAt: now,
      };
      await userRef.set(userData);
    }

    // Determine current subscription tier
    const rawTier = userData.tier || userData.subscriptionTier || "free";
    const tier: QuotaTier = (rawTier === "pro" || rawTier === "enterprise" || rawTier === "developer" || rawTier === "vip" || rawTier === "beta" || rawTier === "lifetime")
      ? rawTier as QuotaTier
      : "free";

    // Reconcile and check daily reset (also honor admin manualResetTime)
    const now = new Date();
    const todayStr = getUTCOfToday();
    const dbResetAt = userData.resetAt?.toDate ? (userData.resetAt as Timestamp).toDate() : null;
    const manualResetMs = settings.manualResetTime ? new Date(settings.manualResetTime).getTime() : 0;
    const userUpdatedMs = userData.updatedAt?.toDate
      ? (userData.updatedAt as Timestamp).toDate().getTime()
      : userData.updatedAt
      ? new Date(userData.updatedAt).getTime()
      : 0;
    let mustReset = false;

    if (!dbResetAt || dbResetAt < now || userData.lastUsageDate !== todayStr || (manualResetMs > 0 && userUpdatedMs < manualResetMs)) {
      mustReset = true;
    }

    // Load current balances
    let balances = userData.quotaBalances || {};
    const tierLimits = settings.limits[tier];

    // Ensure all standard resources exist in balances
    let updatedBalances = { ...balances };
    let hasChanges = false;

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
        hasChanges = true;
      } else {
        // Update limit dynamically based on settings override
        if (updatedBalances[resource].limit !== limitVal || updatedBalances[resource].unlimited !== isUnlimited) {
          updatedBalances[resource].limit = limitVal;
          updatedBalances[resource].unlimited = isUnlimited;
          hasChanges = true;
        }
      }

      // Check daily reset on specific daily resources
      if (mustReset && (resource === "daily_uses" || resource === "api_calls")) {
        updatedBalances[resource].used = 0;
        updatedBalances[resource].resetAt = getNextUTCMidnightISO();
        hasChanges = true;
      }
    }

    // Write updates back to Firestore if changes or resets occurred
    if (hasChanges || mustReset) {
      const updates: Record<string, any> = {
        quotaBalances: updatedBalances,
        updatedAt: now,
      };

      if (mustReset) {
        updates.dailyUsage = 0;
        updates.dailyUsageCount = 0;
        updates.lastUsageDate = todayStr;
        updates.dailyUsageDate = todayStr;
        updates.resetAt = Timestamp.fromDate(new Date(getNextUTCMidnightISO()));
      }

      // Sync simple top-level fields for compatibility
      updates.dailyLimit = tierLimits.daily_uses ?? 5;
      updates.unlimited = tierLimits.daily_uses === "unlimited";
      updates.tier = tier;

      await userRef.update(updates);
      balances = updatedBalances;
    }

    return NextResponse.json({
      balances,
      tier,
      maintenanceMode: settings.maintenanceMode,
      quotaDisabled: settings.quotaDisabled,
      toolCosts: settings.toolCosts,
    });
  } catch (error: any) {
    const isQuotaExhausted =
      error?.code === 8 ||
      String(error?.message).toLowerCase().includes("quota exceeded") ||
      String(error?.message).includes("RESOURCE_EXHAUSTED");

    if (isQuotaExhausted) {
      console.warn("[Quota GET API] Database quota exceeded, returning resilient free-tier quota balances");
      return NextResponse.json({
        balances: {
          daily: { used: 0, limit: 5, remaining: 5, resetAt: getNextUTCMidnightISO() },
          monthly: { used: 0, limit: 50, remaining: 50 },
          credits: { balance: 0 },
        },
        tier: "free",
        maintenanceMode: false,
        quotaDisabled: false,
        databaseQuotaExceeded: true,
      });
    }

    console.error("[Quota GET API] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
