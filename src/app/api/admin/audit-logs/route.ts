import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import {
  getAdminContext,
  isQuotaExceededError,
  normalizeAuditLogDoc,
  toDateSafe,
} from "@/lib/admin/helpers";

export const dynamic = "force-dynamic";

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
    const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get("limit") || "50", 10) || 50));
    const lastId = url.searchParams.get("lastId") || "";
    const action = url.searchParams.get("action") || "";
    const source = url.searchParams.get("source") || "";
    const search = url.searchParams.get("search") || "";
    const adminEmail = url.searchParams.get("adminEmail") || "";
    const targetEmail = url.searchParams.get("targetEmail") || "";

    const [adminSnap, toolSnap] = await Promise.all([
      adminDb.collection("admin_audit_logs").orderBy("timestamp", "desc").limit(200).get().catch(() => null),
      adminDb.collection("tool_audit_logs").limit(100).get().catch(() => null),
    ]);

    const adminLogs = adminSnap
      ? adminSnap.docs.map((doc) => normalizeAuditLogDoc(doc.id, doc.data(), "admin"))
      : [];
    const toolLogs = toolSnap
      ? toolSnap.docs.map((doc) => normalizeAuditLogDoc(doc.id, doc.data(), "tool"))
      : [];

    let logs = [...adminLogs, ...toolLogs].sort(
      (a, b) => (toDateSafe(b.timestamp)?.getTime() || 0) - (toDateSafe(a.timestamp)?.getTime() || 0)
    );

    if (action && action !== "ALL") {
      logs = logs.filter((l) => l.action === action);
    }
    if (source && source !== "ALL") {
      logs = logs.filter((l) => (l.sourceModule || "").toLowerCase().includes(source.toLowerCase()));
    }
    if (adminEmail) {
      const q = adminEmail.toLowerCase();
      logs = logs.filter((l) => (l.adminEmail || "").toLowerCase().includes(q));
    }
    if (targetEmail) {
      const q = targetEmail.toLowerCase();
      logs = logs.filter((l) => (l.targetEmail || "").toLowerCase().includes(q));
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      logs = logs.filter(
        (l) =>
          l.action.toLowerCase().includes(q) ||
          (l.adminEmail || "").toLowerCase().includes(q) ||
          (l.targetEmail || "").toLowerCase().includes(q) ||
          (l.sourceModule || "").toLowerCase().includes(q) ||
          (l.correlationId || "").toLowerCase().includes(q) ||
          (l.reason || "").toLowerCase().includes(q)
      );
    }

    const total = logs.length;
    let startIdx = 0;
    if (lastId) {
      const idx = logs.findIndex((l) => l.id === lastId);
      if (idx !== -1) startIdx = idx + 1;
    }

    const paginatedLogs = logs.slice(startIdx, startIdx + limit);
    const nextLastId = startIdx + limit < total && paginatedLogs.length > 0 ? paginatedLogs[paginatedLogs.length - 1].id : "";

    return NextResponse.json({
      success: true,
      logs: paginatedLogs,
      nextLastId,
      total,
    });
  } catch (error: any) {
    console.error("GET audit logs error:", error);
    const quotaHit = isQuotaExceededError(error);
    return NextResponse.json(
      { error: quotaHit ? "Firestore quota exceeded (RESOURCE_EXHAUSTED)." : "Failed to fetch audit logs" },
      { status: quotaHit ? 429 : 500 }
    );
  }
}
