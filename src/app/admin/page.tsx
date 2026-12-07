// src/app/admin/page.tsx

import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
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
  ArrowLeft,
  Terminal,
} from "lucide-react";
import { getAdminOverviewMetrics } from "@/services/admin-metrics.service";
import { AdminOverviewDashboard } from "@/components/admin/AdminOverviewDashboard";

export const metadata = {
  title: "Admin Control Center | Utool Workspace",
  description: "Unified operational portal for UTool SaaS analytics, tool lifecycle, error monitoring, and user management.",
};

export default async function AdminPortalPage() {
  // 1. Authorize: verify user is logged in and is an Admin
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  // 2. Fetch real aggregate metrics for the initial 7d view
  const overviewStats = await getAdminOverviewMetrics("7d");

  // Define operational modules
  const modules = [
    {
      title: "Tool Lifecycle Tracker",
      desc: "Manage UTool's 300+ utilities. Toggle statuses, completion progress sliders, gate checklists (FE/BE/API/tested/production), and expected feature sets.",
      link: "/admin/tools",
      icon: Sliders,
      status: "Active",
      statusColor: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
    {
      title: "Customer Support & Reviews",
      desc: "Track client support tickets, verified tool reviews, and user feedback. Reply directly to tickets, manage priorities, and moderate reviews.",
      link: "/admin/support",
      icon: LifeBuoy,
      status: "Active",
      statusColor: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
    {
      title: "Error Monitoring & Diagnostics",
      desc: "Live operational telemetry on application errors, grouped diagnostic codes, failure trends, and correlation ID lookups across all tools and routes.",
      link: "/admin/errors",
      icon: Bug,
      status: "Active",
      statusColor: "bg-red-500/10 text-red-400 border-red-500/20",
    },
    {
      title: "System Audit Logs",
      desc: "Inspect full append-only history logs of all administrative tier overrides, quota adjustments, tool status changes, and reason trackers.",
      link: "/admin/audit-logs",
      icon: Activity,
      status: "Active",
      statusColor: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    },
    {
      title: "User Quota Manager",
      desc: "Manage user profiles, override subscription tiers (Free, Pro, Enterprise), view daily credits usage logs, and apply manual limits.",
      link: "/admin/quota",
      icon: Users,
      status: "Active",
      statusColor: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
    {
      title: "Advertisement Control Manager",
      desc: "Configure system-wide ad settings, GDPR/CCPA consent, placement capping rules, provider selections, and review real-time revenue analytics.",
      link: "/admin/ads",
      icon: Sliders,
      status: "Active",
      statusColor: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
    {
      title: "Quality & Compliance Audit",
      desc: "Inspect site-wide SEO metadata, canonical coverage, content completeness, and AdSense placement compliance across all tools and articles.",
      link: "/admin/quality-audit",
      icon: Shield,
      status: "Active",
      statusColor: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans py-12 px-6 max-w-7xl mx-auto space-y-10 relative overflow-hidden">
      {/* Decorative radial glows */}
      <div className="absolute top-[-10%] left-[20%] w-[600px] h-[600px] bg-purple-500/[0.05] rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[5%] right-[-5%] w-[500px] h-[500px] bg-indigo-500/[0.04] rounded-full blur-[120px] pointer-events-none" />

      {/* Nav header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-border/80 pb-6">
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors group"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
            Return to Marketplace
          </Link>
          <h1 className="text-display-s md:text-display-md font-black tracking-tight leading-none mt-2 flex items-center gap-2.5">
            <Shield className="h-8 w-8 text-purple-500" />
            Admin Operations Center
          </h1>
          <p className="text-body-s text-muted-foreground mt-2 max-w-xl">
            Live operations dashboard for UTool performance telemetry, tool execution health, support tickets, and system monitoring.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono bg-muted/40 border border-border px-3 py-1.5 rounded-lg w-fit">
          <Terminal className="h-3.5 w-3.5" />
          <span>Operator: {user.name || user.email}</span>
        </div>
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
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-primary group-hover:scale-105 transition-transform duration-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${mod.statusColor}`}>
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
