// src/components/admin/AdminOverviewDashboard.tsx

"use client";

import React, { useState } from "react";
import {
  Zap,
  Users,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Star,
  ArrowUpRight,
  RefreshCw,
  DollarSign,
} from "lucide-react";
import { AdminOverviewStats } from "@/services/admin-metrics.service";
import Link from "next/link";
import { toast } from "sonner";

interface AdminOverviewDashboardProps {
  initialStats: AdminOverviewStats;
}

function formatCurrencyBreakdown(byCurrency: Record<string, number>) {
  const entries = Object.entries(byCurrency);
  if (entries.length === 0) return "₹0";
  return entries
    .map(([currency, amount]) => {
      try {
        return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
          style: "currency",
          currency,
          maximumFractionDigits: 2,
        }).format(amount);
      } catch {
        return `${currency} ${amount.toFixed(2)}`;
      }
    })
    .join(" · ");
}

export function AdminOverviewDashboard({ initialStats }: AdminOverviewDashboardProps) {
  const [stats, setStats] = useState<AdminOverviewStats>(initialStats);
  const [range, setRange] = useState<"24h" | "7d" | "30d" | "all">(initialStats.timeRange || "7d");
  const [loading, setLoading] = useState(false);

  const handleRangeChange = async (newRange: "24h" | "7d" | "30d" | "all") => {
    setRange(newRange);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?range=${newRange}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.success && data.overview) {
        setStats(data.overview as AdminOverviewStats);
      } else {
        throw new Error(data.error || "Invalid analytics payload");
      }
    } catch (err: any) {
      toast.error("Failed to refresh metrics: " + (err?.message || "Network error"));
    } finally {
      setLoading(false);
    }
  };

  const exec = stats.executions;
  const userStats = stats.users;
  const quota = stats.quotaActivity;
  const revenue = stats.revenue;

  const displayedRuns = exec.total > 0 ? exec.total : quota.totalExecutionsInRange;
  const displayedFailures = exec.total > 0 ? exec.failed : quota.failedExecutionsInRange;

  return (
    <div className="space-y-8">
      {/* System Alert Notice */}
      {stats.systemNotice && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 ${
            stats.systemNotice.type === "error"
              ? "bg-red-500/10 border-red-500/30 text-red-400"
              : "bg-amber-500/10 border-amber-500/30 text-amber-300"
          }`}
        >
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-400" />
          <div className="space-y-1 text-xs">
            <h4 className="font-bold uppercase tracking-wider text-[11px]">
              {stats.systemNotice.type === "error" ? "Operational Service Degraded" : "Database Notice"}
            </h4>
            <p className="text-muted-foreground/90 leading-relaxed">
              {stats.systemNotice.message}
            </p>
          </div>
        </div>
      )}

      {/* Time-Range Filter & Meta Bar */}
      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-3 bg-card/40 border border-border/80 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Time Filter:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(["24h", "7d", "30d", "all"] as const).map((r) => (
              <button
                key={r}
                onClick={() => handleRangeChange(r)}
                disabled={loading}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                  range === r
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {r === "24h"
                  ? "Last 24 Hours"
                  : r === "7d"
                  ? "Last 7 Days"
                  : r === "30d"
                  ? "Last 30 Days"
                  : "All Time"}
              </button>
            ))}
          </div>
          <button
            onClick={() => handleRangeChange(range)}
            disabled={loading}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition cursor-pointer"
            title="Refresh metrics"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-muted-foreground">
          <span>
            Timezone: <strong className="text-foreground">{stats.timezone}</strong>
          </span>
          <span>·</span>
          <span>
            Live tools: <strong className="text-foreground">{stats.coverage.functionalToolsCount}</strong> / {stats.coverage.totalRegisteredTools} base
          </span>
          <span>·</span>
          <span>
            Telemetry: <strong className="text-foreground">{stats.coverage.instrumentedToolsCount}</strong> active ({stats.coverage.coveragePercent}%)
          </span>
        </div>
      </div>

      {/* Main KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Tool Executions */}
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-widest">Tool Executions</span>
            <Zap className="h-4 w-4 text-purple-400" />
          </div>
          <div className="text-3xl font-black text-foreground">
            {displayedRuns.toLocaleString()}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {exec.total > 0 && exec.successRatePercent !== null ? (
              <span className="text-emerald-400 font-bold">{exec.successRatePercent}% success</span>
            ) : quota.totalExecutionsInRange > 0 ? (
              <span className="text-purple-400 font-semibold">From quota logs</span>
            ) : (
              <span className="text-muted-foreground">No executions recorded</span>
            )}
            {displayedFailures > 0 && (
              <span className="text-red-400 font-semibold">({displayedFailures} failed)</span>
            )}
          </div>
        </div>

        {/* Processing Duration */}
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-widest">Duration (Avg / p95)</span>
            <Clock className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-3xl font-black text-foreground">
            {exec.averageDurationMs !== null ? `${exec.averageDurationMs}ms` : "—"}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {exec.p95DurationMs !== null ? (
              <span>
                p95: <strong className="text-foreground">{exec.p95DurationMs}ms</strong>
              </span>
            ) : (
              <span>No duration samples yet</span>
            )}
          </div>
        </div>

        {/* Registered Users */}
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-widest">Registered Users</span>
            <Users className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-black text-foreground">
            {userStats.totalRegistered.toLocaleString()}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <span>+{userStats.newRegistrationsInRange} new</span>
            <span>·</span>
            <span className="text-emerald-400 font-semibold">{userStats.activeUsersToday} active 24h</span>
          </div>
        </div>

        {/* Revenue (billing_history) */}
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-widest">Revenue ({range})</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-foreground truncate" title={formatCurrencyBreakdown(revenue.byCurrency)}>
            {formatCurrencyBreakdown(revenue.byCurrency)}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {revenue.paidTransactions} paid · {userStats.proSubscribers + userStats.enterpriseSubscribers} paid plans
          </div>
        </div>

        {/* User Reviews */}
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-widest">User Reviews</span>
            <Star className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-foreground">
            {stats.reviews.total}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            {stats.reviews.averageRating !== null ? (
              <>
                <span className="text-amber-400 font-bold flex items-center gap-0.5">
                  <Star className="h-3 w-3 fill-current inline" />
                  {stats.reviews.averageRating}
                </span>
                <span>avg rating ({stats.reviews.fiveStarCount} 5★)</span>
              </>
            ) : (
              <span>No rated reviews yet</span>
            )}
          </div>
        </div>
      </div>

      {/* Live Quota Health Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border/80 bg-card/25 px-4 py-3 flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-semibold">Today&apos;s Quota Units</span>
          <strong className="font-mono text-foreground">{quota.creditsConsumedToday.toLocaleString()}</strong>
        </div>
        <div className="rounded-xl border border-border/80 bg-card/25 px-4 py-3 flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-semibold">Today&apos;s AI Requests</span>
          <strong className="font-mono text-purple-400">{quota.aiRequestsToday.toLocaleString()}</strong>
        </div>
        <div className="rounded-xl border border-border/80 bg-card/25 px-4 py-3 flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-semibold">API Requests ({range})</span>
          <strong className="font-mono text-foreground">
            {stats.api.totalRequests.toLocaleString()}
            {stats.api.errorCount > 0 && (
              <span className="text-red-400 ml-1">({stats.api.errorCount} err)</span>
            )}
          </strong>
        </div>
        <div className="rounded-xl border border-border/80 bg-card/25 px-4 py-3 flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-semibold">Storage Used</span>
          <strong className="font-mono text-foreground">
            {(userStats.storageUsedBytes / (1024 * 1024 * 1024)).toFixed(2)} GB
          </strong>
        </div>
      </div>

      {/* Operational Highlights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most-Used Tools */}
        <div className="border border-border rounded-2xl bg-card/30 p-5 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-purple-400" />
              Most Active Utilities ({range})
            </h3>
            <Link
              href="/admin/tools"
              className="text-[11px] font-bold text-primary hover:text-primary/80 transition flex items-center gap-0.5"
            >
              <span>View All</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.topTools.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No tool executions recorded in this time range.
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.topTools.slice(0, 5).map((t) => (
                <div
                  key={t.toolId}
                  className="p-3 rounded-xl border border-border bg-card/40 flex items-center justify-between"
                >
                  <div className="min-w-0 pr-2">
                    <h4 className="text-xs font-bold text-foreground truncate">{t.name}</h4>
                    <span className="font-mono text-[10px] text-muted-foreground">{t.toolId}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-black text-foreground">
                      {t.executions.toLocaleString()} runs
                    </span>
                    {t.failures > 0 ? (
                      <span className="block text-[10px] text-red-400 font-semibold">
                        {t.failures} failed ({t.failureRatePercent}%)
                      </span>
                    ) : (
                      <span className="block text-[10px] text-emerald-400 font-semibold">
                        0 failures logged
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Highest Failure Rates */}
        <div className="border border-border rounded-2xl bg-card/30 p-5 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Highest Failure Rates
            </h3>
            <Link
              href="/admin/errors"
              className="text-[11px] font-bold text-red-400 hover:text-red-300 transition flex items-center gap-0.5"
            >
              <span>Error Diagnostics</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.highestFailureTools.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              <CheckCircle2 className="h-6 w-6 text-emerald-400 mx-auto mb-2" />
              Zero tool execution failures recorded for this time range.
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.highestFailureTools.map((t) => (
                <div
                  key={t.toolId}
                  className="p-3 rounded-xl border border-red-500/20 bg-red-500/5 flex items-center justify-between"
                >
                  <div className="min-w-0 pr-2">
                    <h4 className="text-xs font-bold text-foreground truncate">{t.name}</h4>
                    <span className="font-mono text-[10px] text-muted-foreground">{t.toolId}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-black text-red-400">
                      {t.failureRatePercent}% Failure Rate
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
                      {t.failures} of {t.executions} failed
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
