import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redirect } from "next/navigation";
import Link from "next/link";
import { runWebsiteQualityAudit } from "@/lib/seo/quality-audit";
import { ArrowLeft, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Quality & Compliance Audit | UTool Admin",
  robots: { index: false, follow: false },
};

export default async function AdminQualityAuditPage() {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  const report = runWebsiteQualityAudit();
  const criticalAndHigh = report.issues.filter(
    (i) => i.severity === "Critical" || i.severity === "High"
  );

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-10 max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Website Quality &amp; AdSense Compliance Audit
          </h1>
          <p className="text-xs text-muted-foreground">
            Generated at {new Date(report.generatedAt).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <p className="text-[11px] font-bold uppercase text-muted-foreground">Pages Audited</p>
          <p className="text-2xl font-black">{report.totalPagesAudited}</p>
          <p className="text-[11px] text-muted-foreground">
            {report.liveToolsCount} live tools · {report.blogPostsCount} blog guides
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <p className="text-[11px] font-bold uppercase text-muted-foreground">Passing</p>
          <p className="text-2xl font-black text-emerald-500 flex items-center gap-2">
            {report.totalPassing} <CheckCircle2 className="h-5 w-5" />
          </p>
          <p className="text-[11px] text-muted-foreground">No critical/high SEO or ad issues</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <p className="text-[11px] font-bold uppercase text-muted-foreground">Critical / High</p>
          <p className="text-2xl font-black text-amber-500 flex items-center gap-2">
            {report.criticalCount} / {report.highCount} <AlertTriangle className="h-5 w-5" />
          </p>
          <p className="text-[11px] text-muted-foreground">
            {report.totalNeedingImprovement} pages needing improvement
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <p className="text-[11px] font-bold uppercase text-muted-foreground">NoIndex Guarded</p>
          <p className="text-2xl font-black text-primary flex items-center gap-2">
            {report.noIndexVariantsCount + report.plannedToolsCount} <ShieldCheck className="h-5 w-5" />
          </p>
          <p className="text-[11px] text-muted-foreground">
            {report.noIndexVariantsCount} variants · {report.plannedToolsCount} planned
          </p>
        </div>
      </div>

      {/* Issues Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-bold">
            Critical &amp; High Priority Issues ({criticalAndHigh.length})
          </h2>
        </div>
        {criticalAndHigh.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No critical or high-priority automated issues detected.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {criticalAndHigh.slice(0, 50).map((issue, idx) => (
              <div key={idx} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <span className="font-mono font-bold text-foreground">{issue.url}</span>
                  <p className="text-muted-foreground">{issue.message}</p>
                </div>
                <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border border-border w-fit">
                  {issue.severity} · {issue.category}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
