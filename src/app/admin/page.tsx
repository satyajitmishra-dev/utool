// src/app/admin/page.tsx

import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { adminDb } from "@/lib/firebase-admin";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Sliders,
  LifeBuoy,
  Shield,
  Activity,
  Users,
  Bug,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { getAdminOverviewMetrics, getAdminErrorMetrics } from "@/services/admin-metrics.service";
import { AdminOverviewDashboard } from "@/components/admin/AdminOverviewDashboard";
import { runWebsiteQualityAudit } from "@/lib/seo/quality-audit";
import { TOOL_REGISTRY, FUNCTIONAL_SLUGS } from "@/config/tool-registry";
import { DEFAULT_GLOBAL_AD_CONFIG } from "@/lib/ads/config";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Control Center | Utool Workspace",
  description: "Unified operational portal for UTool SaaS analytics, tool lifecycle, error monitoring, and user management.",
};

export default async function AdminPortalPage() {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  // Gather real live stats across every module in parallel
  const [overviewStats, errorMetrics, qualityReport, moduleCounts] = await Promise.all([
    getAdminOverviewMetrics("7d"),
    getAdminErrorMetrics(),
    Promise.resolve().then(() => runWebsiteQualityAudit()),
    (async () => {
      let openTickets = 0;
      let totalTickets = 0;
      let auditCount = 0;
      let adEnabled = DEFAULT_GLOBAL_AD_CONFIG.enabled;
      let adKillSwitch = DEFAULT_GLOBAL_AD_CONFIG.emergencyKillSwitch;
      try {
        const [ticketsSnap, adminAuditSnap, toolAuditSnap, adConfigSnap] = await Promise.all([
          adminDb.collection("supportTickets").get().catch(() => null),
          adminDb.collection("admin_audit_logs").count().get().catch(() => null),
          adminDb.collection("tool_audit_logs").count().get().catch(() => null),
          adminDb.collection("settings").doc("adConfig").get().catch(() => null),
        ]);
        if (ticketsSnap) {
          totalTickets = ticketsSnap.size;
          openTickets = ticketsSnap.docs.filter((d) => {
            const st = String(d.data()?.status || "Open").toLowerCase();
            return st !== "resolved" && st !== "closed";
          }).length;
        }
        auditCount = (adminAuditSnap?.data().count || 0) + (toolAuditSnap?.data().count || 0);
        if (adConfigSnap?.exists) {
          const ac = adConfigSnap.data() || {};
          adEnabled = ac.enabled !== false;
          adKillSwitch = Boolean(ac.emergencyKillSwitch);
        }
      } catch {
        // Leave counts at zero if Firestore is temporarily unreachable
      }
      return { openTickets, totalTickets, auditCount, adEnabled, adKillSwitch };
    })(),
  ]);

  const baseToolsCount = TOOL_REGISTRY.filter((t) => !t.intentVariant).length;
  const openErrorsCount = errorMetrics.recentErrors.filter((e) => e.status !== "resolved").length;

  const modules = [
    {
      title: "Tool Lifecycle Tracker",
      desc: `${FUNCTIONAL_SLUGS.size} functional of ${baseToolsCount} base tools (${TOOL_REGISTRY.length} total incl. variants). Toggle statuses, gate checklists, and notes.`,
      link: "/admin/tools",
      icon: Sliders,
      status: `${FUNCTIONAL_SLUGS.size} / ${baseToolsCount} Live`,
      statusColor: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
    {
      title: "Customer Support & Reviews",
      desc: `${moduleCounts.totalTickets} total tickets and ${overviewStats.reviews.total} reviews recorded. Reply directly to tickets, resolve issues, and moderate reviews.`,
      link: "/admin/support",
      icon: LifeBuoy,
      status: moduleCounts.openTickets > 0 ? `${moduleCounts.openTickets} Open` : "0 Open",
      statusColor:
        moduleCounts.openTickets > 0
          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
          : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
    {
      title: "Error Monitoring & Diagnostics",
      desc: `${errorMetrics.recentErrors.length} recent errors across ${errorMetrics.groupedErrors.length} error codes. Inspect traces and update resolution status.`,
      link: "/admin/errors",
      icon: Bug,
      status: errorMetrics.systemNotice
        ? "Degraded"
        : openErrorsCount > 0
        ? `${openErrorsCount} Open`
        : "0 Open",
      statusColor:
        errorMetrics.systemNotice || openErrorsCount > 0
          ? "bg-red-500/10 text-red-400 border-red-500/20"
          : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
    {
      title: "System Audit Logs",
      desc: `${moduleCounts.auditCount.toLocaleString()} combined admin and tool lifecycle records. Filter actions, inspect diffs, and paginate history.`,
      link: "/admin/audit-logs",
      icon: Activity,
      status: `${moduleCounts.auditCount.toLocaleString()} Logs`,
      statusColor: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    },
    {
      title: "User Quota Manager",
      desc: `${overviewStats.users.totalRegistered.toLocaleString()} registered accounts, ${overviewStats.quotaActivity.creditsConsumedToday.toLocaleString()} quota units used today. Manage tiers, credits, and limits.`,
      link: "/admin/quota",
      icon: Users,
      status: overviewStats.quotaActivity.maintenanceMode
        ? "Maintenance"
        : overviewStats.quotaActivity.quotaDisabled
        ? "Quotas Off"
        : `${overviewStats.users.totalRegistered.toLocaleString()} Users`,
      statusColor: overviewStats.quotaActivity.maintenanceMode
        ? "bg-red-500/10 text-red-400 border-red-500/20"
        : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
    {
      title: "Monetization → Ads Manager",
      desc: "Manage Google AdSense, Adsterra placements, encrypted API credentials, consent controls, and provider-reported analytics.",
      link: "/admin/monetization/ads-manager",
      icon: Sliders,
      status: moduleCounts.adKillSwitch
        ? "Kill Switch"
        : moduleCounts.adEnabled
        ? "Enabled"
        : "Paused",
      statusColor: moduleCounts.adKillSwitch
        ? "bg-red-500/10 text-red-400 border-red-500/20"
        : moduleCounts.adEnabled
        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
        : "bg-amber-500/10 text-amber-400 border-amber-500/20",
    },
    {
      title: "Quality & Compliance Audit",
      desc: `${qualityReport.totalPassing} of ${qualityReport.totalPagesAudited} audited pages passing (${qualityReport.criticalCount} critical, ${qualityReport.highCount} high issues).`,
      link: "/admin/quality-audit",
      icon: Shield,
      status:
        qualityReport.criticalCount > 0
          ? `${qualityReport.criticalCount} Critical`
          : `${qualityReport.totalPassing}/${qualityReport.totalPagesAudited} Pass`,
      statusColor:
        qualityReport.criticalCount > 0
          ? "bg-red-500/10 text-red-400 border-red-500/20"
          : qualityReport.highCount > 0
          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
          : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
  ];

  return (
    <div className="py-8 px-6 max-w-7xl mx-auto space-y-8 relative overflow-hidden">
      {/* Decorative radial glows */}
      <div className="absolute top-[-10%] left-[20%] w-[600px] h-[600px] bg-purple-500/[0.05] rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[5%] right-[-5%] w-[500px] h-[500px] bg-indigo-500/[0.04] rounded-full blur-[120px] pointer-events-none" />

      {/* Page Title */}
      <div className="border-b border-border/80 pb-5">
        <h1 className="text-display-s md:text-display-md font-black tracking-tight leading-none flex items-center gap-2.5">
          <Shield className="h-7 w-7 text-purple-500" />
          Admin Operations Center
        </h1>
        <p className="text-body-s text-muted-foreground mt-2 max-w-2xl">
          Live operations dashboard for UTool performance telemetry, quota usage, support tickets, errors, and compliance.
        </p>
      </div>

      {/* Real-time Operational KPIs & Range Filter */}
      <AdminOverviewDashboard initialStats={overviewStats} />

      {/* Management Modules Grid */}
      <div className="space-y-6 pt-4">
        <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-purple-500" />
          Management Modules
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((mod, index) => {
            const Icon = mod.icon;

            return (
              <Link
                key={index}
                href={mod.link}
                className="group glass-card border border-white/[0.06] rounded-3xl p-7 flex flex-col justify-between min-h-[220px] cursor-pointer bg-card/45 hover:border-purple-500/40 hover:bg-card/75 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(99,102,241,0.04)] transition-all duration-300"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-10 w-10 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-primary group-hover:scale-105 transition-transform duration-300 shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md border whitespace-nowrap ${mod.statusColor}`}>
                      {mod.status}
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-foreground tracking-tight group-hover:text-purple-500 transition-colors">
                    {mod.title}
                  </h3>

                  <p className="text-[11.5px] text-muted-foreground leading-relaxed font-medium line-clamp-3">
                    {mod.desc}
                  </p>
                </div>

                <div className="flex items-center gap-1 text-[11px] font-bold text-purple-400 group-hover:text-purple-300 pt-6 transition-colors leading-none">
                  <span>Manage Module</span>
                  <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
