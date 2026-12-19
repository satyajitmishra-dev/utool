import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redis } from "@/lib/redis";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getNextUTCMidnightISO, getUTCOfToday } from "@/lib/quota/quota-utils";
import { QuotaResourceType } from "@/lib/quota/quota-types";
import { writeAdminAuditLog } from "@/lib/admin/helpers";

async function safeRedisDel(key: string) {
  try {
    await redis.del(key);
  } catch (err) {
    console.warn(`[Quota Reset API] Redis del failed for ${key}:`, err);
  }
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const user = await getAuthUser();
    if (!user || !(await isAdmin(user.uid))) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const { action, targetUid, resource, amount, limits, toolCosts, quotaDisabled, maintenanceMode, tier, reason } = body;

    if (!action) {
      return NextResponse.json({ error: "Missing parameter: action" }, { status: 400 });
    }

    const ipAddress = req.headers.get("x-forwarded-for") || "server";
    const userAgent = req.headers.get("user-agent") || "unknown";
    const adminEmail = user.email || "unknown";

    // 1. UPDATE GLOBAL SYSTEM CONFIGURATION
    if (action === "update_settings") {
      const configRef = adminDb.collection("system_settings").doc("quota_limits");
      const beforeSnap = await configRef.get();
      const beforeData = beforeSnap.exists ? beforeSnap.data() || {} : {};

      const updates: Record<string, any> = {};
      if (limits !== undefined) updates.limits = limits;
      if (toolCosts !== undefined) updates.toolCosts = toolCosts;
      if (quotaDisabled !== undefined) updates.quotaDisabled = Boolean(quotaDisabled);
      if (maintenanceMode !== undefined) updates.maintenanceMode = Boolean(maintenanceMode);

      await configRef.set(updates, { merge: true });
      await safeRedisDel("system:quota_limits");

      const changedFields = Object.keys(updates).map((k) => ({
        field: k,
        before: beforeData[k] ?? null,
        after: updates[k],
      }));

      await writeAdminAuditLog({
        adminUid: user.uid,
        adminEmail,
        action: "UPDATE_QUOTA_SETTINGS",
        sourceModule: "Quota Settings",
        changedFields,
        reason: reason || "Updated global quota limits configuration",
        ipAddress,
        userAgent,
        executionDurationMs: Date.now() - startTime,
      });

      return NextResponse.json({ success: true, message: "System settings updated successfully." });
    }

    // 2. RESET SINGLE USER QUOTA BALANCES
    if (action === "reset_user") {
      if (!targetUid) {
        return NextResponse.json({ error: "Missing parameter: targetUid" }, { status: 400 });
      }

      const userRef = adminDb.collection("users").doc(targetUid);
      const userSnap = await userRef.get();

      if (!userSnap.exists) {
        return NextResponse.json({ error: "Target user not found" }, { status: 404 });
      }

      const userData = userSnap.data() || {};
      const balances = userData.quotaBalances || {};
      const updatedBalances = { ...balances };

      for (const resKey of Object.keys(updatedBalances)) {
        updatedBalances[resKey] = {
          ...updatedBalances[resKey],
          used: 0,
          resetAt: getNextUTCMidnightISO(),
        };
      }

      const todayStr = getUTCOfToday();
      await userRef.update({
        quotaBalances: updatedBalances,
        dailyUsage: 0,
        dailyUsageCount: 0,
        lastUsageDate: todayStr,
        dailyUsageDate: todayStr,
        resetAt: Timestamp.fromDate(new Date(getNextUTCMidnightISO())),
        updatedAt: FieldValue.serverTimestamp(),
      });
      await safeRedisDel(`user:usage:${targetUid}`);

      await writeAdminAuditLog({
        adminUid: user.uid,
        adminEmail,
        targetUid,
        targetEmail: userData.email || undefined,
        action: "RESET_USER_QUOTA",
        sourceModule: "Quota Settings",
        changedFields: [
          {
            field: "dailyUsage",
            before: userData.dailyUsage ?? userData.dailyUsageCount ?? 0,
            after: 0,
          },
        ],
        reason: reason || "Manual quota balance reset",
        ipAddress,
        userAgent,
        executionDurationMs: Date.now() - startTime,
      });

      return NextResponse.json({ success: true, message: `Quota balances reset for user ${targetUid}.` });
    }

    // 3. GRANT / REMOVE BONUS CREDITS
    if (action === "grant_credits" || action === "remove_credits") {
      const numericAmount = Number(amount);
      if (!targetUid || !resource || !Number.isFinite(numericAmount) || numericAmount <= 0) {
        return NextResponse.json({ error: "Missing or invalid targetUid, resource, or positive amount" }, { status: 400 });
      }

      const userRef = adminDb.collection("users").doc(targetUid);
      const userSnap = await userRef.get();

      if (!userSnap.exists) {
        return NextResponse.json({ error: "Target user not found" }, { status: 404 });
      }

      const userData = userSnap.data() || {};
      const balances = userData.quotaBalances || {};
      const updatedBalances = { ...balances };
      const balance = {
        ...(updatedBalances[resource as QuotaResourceType] || {
          used: 0,
          limit: 0,
          unlimited: false,
          resetAt: getNextUTCMidnightISO(),
        }),
      };

      const multiplier = action === "grant_credits" ? 1 : -1;

      if (balance.limit === "unlimited") {
        return NextResponse.json({ error: "Cannot modify limits for unlimited resource" }, { status: 400 });
      }

      const oldLimit = Number(balance.limit) || 0;
      const newLimit = Math.max(0, oldLimit + numericAmount * multiplier);
      balance.limit = newLimit;
      updatedBalances[resource as QuotaResourceType] = balance;

      const updates: Record<string, any> = {
        quotaBalances: updatedBalances,
        updatedAt: FieldValue.serverTimestamp(),
      };

      if (resource === "daily_uses") {
        updates.dailyLimit = newLimit;
      }

      await userRef.update(updates);

      await writeAdminAuditLog({
        adminUid: user.uid,
        adminEmail,
        targetUid,
        targetEmail: userData.email || undefined,
        action: action === "grant_credits" ? "GRANT_QUOTA_CAPACITY" : "REMOVE_QUOTA_CAPACITY",
        sourceModule: "Quota Settings",
        changedFields: [{ field: `quotaBalances.${resource}.limit`, before: oldLimit, after: newLimit }],
        reason: reason || `Adjusted ${resource} limit by ${numericAmount * multiplier}`,
        ipAddress,
        userAgent,
        executionDurationMs: Date.now() - startTime,
      });

      return NextResponse.json({ success: true, message: `Modified limit of ${resource} by ${numericAmount * multiplier}. New limit: ${newLimit}.` });
    }

    // 4. OVERRIDE USER TIER
    if (action === "change_tier") {
      if (!targetUid || !tier) {
        return NextResponse.json({ error: "Missing targetUid or tier" }, { status: 400 });
      }

      const userRef = adminDb.collection("users").doc(targetUid);
      const userSnap = await userRef.get();

      if (!userSnap.exists) {
        return NextResponse.json({ error: "Target user not found" }, { status: 404 });
      }

      const userData = userSnap.data() || {};
      const oldTier = userData.subscriptionTier || userData.tier || "free";

      await userRef.update({
        tier,
        subscriptionTier: tier,
        updatedAt: FieldValue.serverTimestamp(),
      });
      await safeRedisDel(`user:tier:${targetUid}`);

      await writeAdminAuditLog({
        adminUid: user.uid,
        adminEmail,
        targetUid,
        targetEmail: userData.email || undefined,
        action: "CHANGE_USER_TIER",
        sourceModule: "Quota Settings",
        changedFields: [{ field: "subscriptionTier", before: oldTier, after: tier }],
        reason: reason || `Changed user tier from ${oldTier} to ${tier}`,
        ipAddress,
        userAgent,
        executionDurationMs: Date.now() - startTime,
      });

      return NextResponse.json({ success: true, message: `Changed user ${targetUid} tier to ${tier}.` });
    }

    // 5. RESET ALL USERS (Global reset timestamp honored by /api/quota & /api/quota/consume)
    if (action === "reset_all") {
      const configRef = adminDb.collection("system_settings").doc("quota_limits");
      const globalResetTime = new Date().toISOString();
      await configRef.set({ manualResetTime: globalResetTime }, { merge: true });
      await safeRedisDel("system:quota_limits");

      await writeAdminAuditLog({
        adminUid: user.uid,
        adminEmail,
        action: "GLOBAL_QUOTA_RESET",
        sourceModule: "Quota Settings",
        changedFields: [{ field: "manualResetTime", before: null, after: globalResetTime }],
        reason: reason || "Triggered global daily quota reset for all users",
        ipAddress,
        userAgent,
        executionDurationMs: Date.now() - startTime,
      });

      return NextResponse.json({ success: true, message: "Triggered global user quota reset signal.", manualResetTime: globalResetTime });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("[Quota Reset API] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
