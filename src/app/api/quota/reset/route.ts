import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redis } from "@/lib/redis";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getNextUTCMidnightISO, getUTCOfToday } from "@/lib/quota/quota-utils";
import { QuotaResourceType } from "@/lib/quota/quota-types";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user || !(await isAdmin(user.uid))) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const { action, targetUid, resource, amount, limits, toolCosts, quotaDisabled, maintenanceMode, tier } = body;

    if (!action) {
      return NextResponse.json({ error: "Missing parameter: action" }, { status: 400 });
    }

    const auditRef = adminDb.collection("admin_audit_logs").doc();
    const auditData: any = {
      operatorUid: user.uid,
      operatorEmail: user.email || "unknown",
      action,
      timestamp: FieldValue.serverTimestamp(),
    };

    // 1. UPDATE GLOBAL SYSTEM CONFIGURATION
    if (action === "update_settings") {
      const configRef = adminDb.collection("system_settings").doc("quota_limits");
      const updates: any = {};
      if (limits !== undefined) updates.limits = limits;
      if (toolCosts !== undefined) updates.toolCosts = toolCosts;
      if (quotaDisabled !== undefined) updates.quotaDisabled = quotaDisabled;
      if (maintenanceMode !== undefined) updates.maintenanceMode = maintenanceMode;

      await configRef.set(updates, { merge: true });

      // Invalidate Redis Configuration cache
      await redis.del("system:quota_limits");

      auditData.details = { updates };
      await auditRef.set(auditData);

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

      // Reset all used limits back to 0
      for (const resKey of Object.keys(updatedBalances)) {
        updatedBalances[resKey].used = 0;
        updatedBalances[resKey].resetAt = getNextUTCMidnightISO();
      }

      await userRef.update({
        quotaBalances: updatedBalances,
        dailyUsage: 0,
        lastUsageDate: getUTCOfToday(),
        resetAt: Timestamp.fromDate(new Date(getNextUTCMidnightISO())),
        updatedAt: FieldValue.serverTimestamp(),
      });

      auditData.targetUid = targetUid;
      auditData.details = { message: "Reset user quota balances" };
      await auditRef.set(auditData);

      return NextResponse.json({ success: true, message: `Quota balances reset for user ${targetUid}.` });
    }

    // 3. GRANT / REMOVE BONUS CREDITS
    if (action === "grant_credits" || action === "remove_credits") {
      if (!targetUid || !resource || amount === undefined) {
        return NextResponse.json({ error: "Missing targetUid, resource, or amount" }, { status: 400 });
      }

      const userRef = adminDb.collection("users").doc(targetUid);
      const userSnap = await userRef.get();

      if (!userSnap.exists) {
        return NextResponse.json({ error: "Target user not found" }, { status: 404 });
      }

      const userData = userSnap.data() || {};
      const balances = userData.quotaBalances || {};
      const updatedBalances = { ...balances };
      const balance = updatedBalances[resource as QuotaResourceType] || {
        used: 0,
        limit: 0,
        unlimited: false,
        resetAt: getNextUTCMidnightISO(),
      };

      const multiplier = action === "grant_credits" ? 1 : -1;

      if (balance.limit === "unlimited") {
        return NextResponse.json({ error: "Cannot modify limits for unlimited resource" }, { status: 400 });
      }

      // Add to limit capacity
      const newLimit = Math.max(0, Number(balance.limit) + amount * multiplier);
      balance.limit = newLimit;
      updatedBalances[resource as QuotaResourceType] = balance;

      const updates: any = {
        quotaBalances: updatedBalances,
        updatedAt: FieldValue.serverTimestamp(),
      };

      if (resource === "daily_uses") {
        updates.dailyLimit = newLimit;
      }

      await userRef.update(updates);

      auditData.targetUid = targetUid;
      auditData.details = { resource, amount, action };
      await auditRef.set(auditData);

      return NextResponse.json({ success: true, message: `Modified limit of ${resource} by ${amount * multiplier}. New limit: ${newLimit}.` });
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

      // Update both new tier and legacy subscriptionTier
      await userRef.update({
        tier,
        subscriptionTier: tier,
        updatedAt: FieldValue.serverTimestamp(),
      });

      auditData.targetUid = targetUid;
      auditData.details = { tier };
      await auditRef.set(auditData);

      return NextResponse.json({ success: true, message: `Changed user ${targetUid} tier to ${tier}.` });
    }

    // 5. RESET ALL USERS (Manual Daily Override)
    if (action === "reset_all") {
      // Since this is a high-cost operation in Firestore, we can perform it in batches or log an override.
      // A typical implementation updates system_settings or signals a reset.
      // For simplicity, we can set a system-wide resetTimestamp that GET /api/quota checks.
      const configRef = adminDb.collection("system_settings").doc("quota_limits");
      const globalResetTime = new Date().toISOString();
      await configRef.update({
        manualResetTime: globalResetTime,
      });

      // Clear cache
      await redis.del("system:quota_limits");

      auditData.details = { globalResetTime };
      await auditRef.set(auditData);

      return NextResponse.json({ success: true, message: "Triggered global user quota reset signal." });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("[Quota Reset API] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
