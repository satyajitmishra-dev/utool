// src/app/admin/errors/page.tsx

import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redirect } from "next/navigation";
import { Bug, CheckCircle2, AlertTriangle } from "lucide-react";
import { getAdminErrorMetrics } from "@/services/admin-metrics.service";
import { AdminErrorsClient } from "@/components/admin/AdminErrorsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Error Monitoring & Diagnostics | Utool Admin",
  description: "Live operational telemetry on application errors, grouped diagnostic codes, and correlation ID traces.",
};

export default async function AdminErrorsPage() {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  const { groupedErrors, recentErrors, systemNotice } = await getAdminErrorMetrics();
  const openCount = recentErrors.filter((e) => e.status !== "resolved").length;

  return (
    <div className="py-8 px-6 max-w-7xl mx-auto space-y-6">
      <div className="border-b border-border/80 pb-5 space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center">
            <Bug className="h-4.5 w-4.5" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-foreground">
            Application Error Monitoring
          </h1>
        </div>
        <p className="text-xs text-muted-foreground">
          Grouped error codes, correlation ID diagnostics, and resolution status tracking.
        </p>
      </div>

      {systemNotice && (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-300 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{systemNotice.message}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Total Recent Errors</span>
          <div className="text-2xl font-black text-red-400">{recentErrors.length}</div>
          <p className="text-[11px] text-muted-foreground">{openCount} unresolved</p>
        </div>

        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Distinct Categories</span>
          <div className="text-2xl font-black text-amber-400">{groupedErrors.length}</div>
          <p className="text-[11px] text-muted-foreground">Grouped by stable error code</p>
        </div>

        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Health Status</span>
          <div
            className={`text-2xl font-black flex items-center gap-2 ${
              systemNotice ? "text-amber-400" : openCount > 0 ? "text-red-400" : "text-emerald-400"
            }`}
          >
            {systemNotice || openCount > 0 ? (
              <AlertTriangle className="h-6 w-6" />
            ) : (
              <CheckCircle2 className="h-6 w-6" />
            )}
            <span>{systemNotice ? "Degraded" : openCount > 0 ? `${openCount} Open` : "Healthy"}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {systemNotice
              ? "Telemetry read interrupted"
              : openCount > 0
              ? "Errors awaiting investigation or resolution"
              : "Zero open errors in latest 100 events"}
          </p>
        </div>
      </div>

      <AdminErrorsClient initialGrouped={groupedErrors} initialErrors={recentErrors} />
    </div>
  );
}
