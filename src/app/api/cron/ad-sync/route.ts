import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getManagedAdSettings } from "@/lib/ads/monetization-server";
import { syncAdsterraAnalytics } from "@/lib/ads/adsterra-api";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization") || "";

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const settings = await getManagedAdSettings();
    if (!settings.syncEnabled) {
      return NextResponse.json({ success: true, skipped: true, reason: "Scheduled sync disabled in Ads Manager." });
    }

    const result = await syncAdsterraAnalytics({ networkId: "adsterra" });
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    const msg = err?.message || "Scheduled sync failed";
    await adminDb
      .collection("ad_settings")
      .doc("global")
      .set({ lastSyncStatus: "error", lastSyncError: msg }, { merge: true })
      .catch(() => null);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
