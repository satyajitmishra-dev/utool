// src/app/admin/audit-logs/page.tsx

import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Activity, ArrowLeft, Terminal } from "lucide-react";
import { adminDb } from "@/lib/firebase-admin";
import { AdminAuditLogsClient, AuditLogItem } from "@/components/admin/AdminAuditLogsClient";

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
  try {
    if (adminDb) {
      const snap = await adminDb
        .collection("admin_audit_logs")
        .orderBy("timestamp", "desc")
        .limit(100)
        .get();

      logs = snap.docs.map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          adminUid: d.adminUid || "system",
          adminEmail: d.adminEmail || "system",
          action: d.action || "UNKNOWN_ACTION",
          targetUid: d.targetUid,
          targetEmail: d.targetEmail,
          sourceModule: d.sourceModule,
          changedFields: d.changedFields,
          reason: d.reason,
          correlationId: d.correlationId,
          requestId: d.requestId,
          ipAddress: d.ipAddress,
          userAgent: d.userAgent,
          status: d.status,
          timestamp: d.timestamp?.toDate ? d.timestamp.toDate().toISOString() : d.timestamp || new Date().toISOString(),
        } as AuditLogItem;
      });
    }
  } catch (err) {
    console.warn("Failed to load initial audit logs:", err);
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans py-10 px-6 max-w-7xl mx-auto space-y-8 relative overflow-hidden">
      {/* Glow */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Nav */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-border/80 pb-5">
        <div className="space-y-1">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
            Back to Admin Operations
          </Link>

          <div className="flex items-center gap-2.5 mt-2">
            <div className="h-8 w-8 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Activity className="h-4.5 w-4.5" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
              System Audit Logs
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Append-only record of all administrative operations, quota modifications, and role updates.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono bg-muted/40 border border-border px-3 py-1.5 rounded-lg w-fit">
          <Terminal className="h-3.5 w-3.5" />
          <span>Operator: {user.name || user.email}</span>
        </div>
      </div>

      <AdminAuditLogsClient initialLogs={logs} />
    </div>
  );
}
