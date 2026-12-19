import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { getAdminContext, writeAdminAuditLog } from "@/lib/admin/helpers";
import { syncAdsterraAnalytics } from "@/lib/ads/adsterra-api";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized || !adminCtx.canWrite) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const result = await syncAdsterraAnalytics({
      startDate: body.startDate,
      finishDate: body.finishDate,
      networkId: body.networkId || "adsterra",
    });

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: body.networkId || "adsterra",
      action: "SYNC_AD_PROVIDER_ANALYTICS",
      sourceModule: "Ads Manager",
      changedFields: [{ field: "syncedRecords", before: null, after: result.syncedRecords }],
      reason: result.message,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    const safeMsg = err?.message || "Sync failed.";
    await adminDb
      .collection("ad_settings")
      .doc("global")
      .set(
        {
          lastSyncStatus: "error",
          lastSyncError: safeMsg,
        },
        { merge: true }
      )
      .catch(() => null);

    return NextResponse.json({ success: false, error: safeMsg }, { status: 502 });
  }
}
