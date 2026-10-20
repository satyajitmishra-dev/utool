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
} from "lucide-react";
import { AdminOverviewStats } from "@/services/admin-metrics.service";
import Link from "next/link";
import { toast } from "sonner";

interface AdminOverviewDashboardProps {
  initialStats: AdminOverviewStats;
}

export function AdminOverviewDashboard({ initialStats }: AdminOverviewDashboardProps) {
  const [stats, setStats] = useState<AdminOverviewStats>(initialStats);
  const [range, setRange] = useState<"24h" | "7d" | "30d" | "all">(
    (initialStats.timeRange as "24h" | "7d" | "30d" | "all") || "7d"
  );
  const [loading, setLoading] = useState(false);

  const handleRangeChange = async (newRange: "24h" | "7d" | "30d" | "all") => {
    setRange(newRange);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?range=${newRange}`);
      const data = await res.json();
      if (data.success && data.stats) {
        setStats((prev) => ({
          ...prev,
          timeRange: newRange,
          users: {
            ...prev.users,
            totalRegistered: data.stats.totalUsers,
            newRegistrationsInRange: data.stats.newUsersToday,
            activeUsersInRange: data.stats.activeUsersToday,
            proSubscribers: data.stats.proUsers,
            enterpriseSubscribers: data.stats.enterpriseUsers,
          },
          executions: {
            total: data.stats.totalExecutions,
            successful: data.stats.successfulExecutions,
            failed: data.stats.failedExecutions,
            successRatePercent: data.stats.successRatePercent,
            failureRatePercent: data.stats.failureRatePercent,
            averageDurationMs: data.stats.averageDurationMs,
            p95DurationMs: data.stats.p95DurationMs,
          },
          api: {
            totalRequests: data.stats.apiRequestsTotal,
            errorCount: data.stats.apiErrorCount,
            errorRatePercent: data.stats.apiRequestsTotal > 0 ? (data.stats.apiErrorCount / data.stats.apiRequestsTotal) * 100 : null,
          },
          reviews: {
            total: data.stats.reviewsTotal,
            averageRating: data.stats.averageRating,
            fiveStarCount: data.stats.fiveStarCount || 0,
          },
          topTools: data.stats.topTools || [],
          highestFailureTools: data.stats.highestFailureTools || [],
        }));
      }
    } catch {
      toast.error("Failed to refresh metrics for selected range");
    } finally {
      setLoading(false);
    }
  };

  const exec = stats.executions;
  const userStats = stats.users;

  return (
    <div className="space-y-8">
      {/* System Alert Notice (e.g. Quota Exceeded / Degraded Mode) */}
      {stats.systemNotice && (
        <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
          stats.systemNotice.type === "error"
            ? "bg-red-500/10 border-red-500/30 text-red-400"
            : "bg-amber-500/10 border-amber-500/30 text-amber-300"
        }`}>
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
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 bg-card/40 border border-border/80 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Time Filter:
          </span>
          <div className="flex items-center gap-1.5">
            {(["24h", "7d", "30d", "all"] as const).map((r) => (
              <button
                key={r}
                onClick={() => handleRangeChange(r)}
                disabled={loading}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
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
        </div>

        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span>Timezone: <strong className="text-foreground">{stats.timezone}</strong></span>
          <span>·</span>
          <span>Coverage: <strong className="text-foreground">{stats.coverage.coveragePercent}%</strong> of tools instrumented</span>
        </div>
      </div>

      {/* Main KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Tool Executions */}
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-widest">Tool Executions</span>
            <Zap className="h-4 w-4 text-purple-400" />
          </div>
          <div className="text-3xl font-black text-foreground">
            {exec.total.toLocaleString()}
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            {exec.successRatePercent !== null ? (
              <span className="text-emerald-400 font-bold">
                {exec.successRatePercent}% Success
              </span>
            ) : (
              <span className="text-muted-foreground">No operations in range</span>
            )}
            {exec.failed > 0 && (
              <span className="text-red-400 font-semibold">
                ({exec.failed} failed)
              </span>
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
              <span>p95: <strong className="text-foreground">{exec.p95DurationMs}ms</strong></span>
            ) : (
              <span>p95 duration calculating...</span>
            )}
          </div>
        </div>

        {/* User Engagement */}
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-widest">Registered Users</span>
            <Users className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-black text-foreground">
            {userStats.totalRegistered.toLocaleString()}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span>+{userStats.newRegistrationsInRange} new</span>
            <span>·</span>
            <span className="text-purple-400 font-semibold">{userStats.proSubscribers + userStats.enterpriseSubscribers} Pro</span>
          </div>
        </div>

        {/* User Reviews */}
        <div className="rounded-2xl border border-border bg-card/40 p-5 space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-widest">Verified Reviews</span>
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
                <span>average rating</span>
              </>
            ) : (
              <span>No reviews submitted yet</span>
            )}
          </div>
        </div>
      </div>

      {/* Operational Highlights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most-Used Tools in Range */}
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
              {stats.topTools.map((t) => (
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
                        100% success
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
              Zero failures recorded for this time range. All tools running reliably!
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
