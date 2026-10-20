// src/app/admin/errors/page.tsx

import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Bug, CheckCircle2, Terminal } from "lucide-react";
import { getAdminErrorMetrics } from "@/services/admin-metrics.service";
import { AdminErrorsClient } from "@/components/admin/AdminErrorsClient";

export const metadata = {
  title: "Error Monitoring & Diagnostics | Utool Admin",
  description: "Live operational telemetry on application errors, grouped diagnostic codes, and correlation ID traces.",
};

export default async function AdminErrorsPage() {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  const { groupedErrors, recentErrors } = await getAdminErrorMetrics();

  return (
    <div className="min-h-screen bg-background text-foreground font-sans py-10 px-6 max-w-7xl mx-auto space-y-8 relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-red-500/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Breadcrumb Navigation */}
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
            <div className="h-8 w-8 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center">
              <Bug className="h-4.5 w-4.5" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
              Application Error Monitoring
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Grouped error codes, correlation ID diagnostics, and failure trends across all tools and routes.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono bg-muted/40 border border-border px-3 py-1.5 rounded-lg w-fit">
          <Terminal className="h-3.5 w-3.5" />
          <span>Operator: {user.name || user.email}</span>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Total Recent Errors</span>
          <div className="text-2xl font-black text-red-400">{recentErrors.length}</div>
          <p className="text-[11px] text-muted-foreground">Recorded across recent operations</p>
        </div>

        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Distinct Categories</span>
          <div className="text-2xl font-black text-amber-400">{groupedErrors.length}</div>
          <p className="text-[11px] text-muted-foreground">Grouped by stable error code</p>
        </div>

        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Health Status</span>
          <div className="text-2xl font-black text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6" />
            <span>Monitored</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Real-time telemetry ingestion active</p>
        </div>
      </div>

      {/* Interactive Errors Table & Diagnostics */}
      <AdminErrorsClient initialGrouped={groupedErrors} initialErrors={recentErrors} />
    </div>
  );
}
