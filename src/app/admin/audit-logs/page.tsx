// src/app/admin/audit-logs/page.tsx

import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redirect } from "next/navigation";
import { Activity, AlertTriangle } from "lucide-react";
import { adminDb } from "@/lib/firebase-admin";
import { AdminAuditLogsClient, AuditLogItem } from "@/components/admin/AdminAuditLogsClient";
import { isQuotaExceededError, normalizeAuditLogDoc, toDateSafe } from "@/lib/admin/helpers";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Administrative Audit Trail | Utool Admin",
  description: "Immutable record of all privileged administrative updates, tier overrides, quota changes, and tool configurations.",
};

export default async function AdminAuditLogsPage() {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  let logs: AuditLogItem[] = [];
  let total = 0;
  let nextLastId = "";
  let notice: string | null = null;

  try {
    if (adminDb) {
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

      const merged = [...adminLogs, ...toolLogs].sort(
        (a, b) => (toDateSafe(b.timestamp)?.getTime() || 0) - (toDateSafe(a.timestamp)?.getTime() || 0)
      );

      total = merged.length;
      logs = merged.slice(0, 50);
      nextLastId = total > 50 && logs.length > 0 ? logs[logs.length - 1].id : "";
    } else {
      notice = "Firebase Admin is not configured in this environment.";
    }
  } catch (err: any) {
    console.warn("Failed to load initial audit logs:", err);
    notice = isQuotaExceededError(err)
      ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Audit log stream is temporarily paused."
      : `Failed to load audit logs: ${err?.message || "Unknown error"}`;
  }

  return (
    <div className="py-8 px-6 max-w-7xl mx-auto space-y-6">
      <div className="border-b border-border/80 pb-5 space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
            <Activity className="h-4.5 w-4.5" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-foreground">
            System Audit Logs
          </h1>
        </div>
        <p className="text-xs text-muted-foreground">
          Combined record of admin actions, quota changes, ad settings updates, and tool lifecycle edits.
        </p>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-300 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{notice}</span>
        </div>
      )}

      <AdminAuditLogsClient initialLogs={logs} initialTotal={total} initialNextLastId={nextLastId} />
    </div>
  );
}
