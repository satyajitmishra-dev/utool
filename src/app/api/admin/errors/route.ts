import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { getAdminErrorMetrics } from "@/services/admin-metrics.service";
import { getAdminContext, writeAdminAuditLog } from "@/lib/admin/helpers";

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

    const metrics = await getAdminErrorMetrics();
    return NextResponse.json({ success: true, ...metrics });
  } catch (error: any) {
    console.error("GET /api/admin/errors error:", error);
    return NextResponse.json({ error: "Failed to load errors" }, { status: 500 });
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
    const { id, status } = body;
    if (!id || !["open", "investigating", "resolved"].includes(status)) {
      return NextResponse.json({ error: "Invalid error id or status" }, { status: 400 });
    }

    const docRef = adminDb.collection("application_errors").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Error record not found" }, { status: 404 });
    }

    const prevStatus = snap.data()?.status || "open";
    await docRef.update({
      status,
      updatedAt: new Date().toISOString(),
      updatedBy: user.email || user.uid,
    });

    await writeAdminAuditLog({
      adminUid: user.uid,
      adminEmail: user.email || "unknown",
      targetUid: id,
      targetEmail: snap.data()?.code || undefined,
      action: "UPDATE_ERROR_STATUS",
      sourceModule: "Error Monitoring",
      changedFields: [{ field: "status", before: prevStatus, after: status }],
      reason: `Marked application error ${id} as ${status}`,
      ipAddress: req.headers.get("x-forwarded-for") || "server",
      userAgent: req.headers.get("user-agent") || "unknown",
      executionDurationMs: Date.now() - startTime,
    });

    return NextResponse.json({ success: true, id, status });
  } catch (error: any) {
    console.error("PATCH /api/admin/errors error:", error);
    return NextResponse.json({ error: "Failed to update error status" }, { status: 500 });
  }
}
