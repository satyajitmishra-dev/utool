"use client";

import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  Activity,
  Layers,
  Database,
  Globe,
  Sparkles,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { GlassCard } from "@/components/ui/glass-card";

function formatRevenue(byCurrency?: Record<string, number>, fallbackTotal = 0, fallbackCurrency = "INR") {
  const entries = byCurrency ? Object.entries(byCurrency) : [];
  if (entries.length === 0) {
    try {
      return new Intl.NumberFormat(fallbackCurrency === "INR" ? "en-IN" : "en-US", {
        style: "currency",
        currency: fallbackCurrency,
        maximumFractionDigits: 2,
      }).format(fallbackTotal);
    } catch {
      return `${fallbackCurrency} ${fallbackTotal}`;
    }
  }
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

export function AnalyticsPanel() {
  const [range, setRange] = useState<"24h" | "7d" | "30d" | "all">("30d");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async (selectedRange = range) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?range=${selectedRange}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      if (d.success) {
        setData(d);
      } else {
        throw new Error(d.error || "Invalid response");
      }
    } catch (e: any) {
      toast.error("Error loading analytics: " + (e.message || "Network Error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(range);
  }, [range]);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <RefreshCw className="h-8 w-8 text-purple-500 animate-spin" />
        <span className="text-sm font-bold text-muted-foreground">Compiling live SaaS analytics...</span>
      </div>
    );
  }

  if (!data || !data.stats) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Failed to compile analytics dashboard data.
      </div>
    );
  }

  const stats = data.stats;
  const charts = data.charts || { growthChartData: [], conversionFunnel: [] };

  const renderGrowthChart = () => {
    const chartPoints = charts.growthChartData || [];
    if (chartPoints.length === 0) {
      return (
        <div className="py-10 text-center text-xs text-muted-foreground">
          No user registration history available yet.
        </div>
      );
    }

    const counts = chartPoints.map((p: any) => Number(p.cumulative ?? p.count) || 0);
    const maxVal = Math.max(...counts, 1);
    const minVal = Math.min(...counts, 0);
    const span = Math.max(maxVal - minVal, 1);

    const width = 500;
    const height = 180;
    const padding = 24;
    const denom = Math.max(chartPoints.length - 1, 1);

    const pointsString = chartPoints
      .map((p: any, idx: number) => {
        const val = Number(p.cumulative ?? p.count) || 0;
        const x = padding + (idx * (width - padding * 2)) / denom;
        const y = height - padding - ((val - minVal) * (height - padding * 2)) / span;
        return `${x},${y}`;
      })
      .join(" ");

    const pathArea = `M ${padding},${height - padding} L ${pointsString} L ${width - padding},${height - padding} Z`;

    return (
      <div className="relative space-y-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible text-foreground">
          <defs>
            <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(252, 82%, 58%)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="hsl(252, 82%, 58%)" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="currentColor" strokeOpacity="0.12" />
          <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3" />
          <path d={pathArea} fill="url(#growthGrad)" />
          <polyline fill="none" stroke="hsl(252, 82%, 58%)" strokeWidth="2.5" points={pointsString} />
          {chartPoints.map((p: any, idx: number) => {
            if (idx % 6 !== 0 && idx !== chartPoints.length - 1) return null;
            const val = Number(p.cumulative ?? p.count) || 0;
            const x = padding + (idx * (width - padding * 2)) / denom;
            const y = height - padding - ((val - minVal) * (height - padding * 2)) / span;
            return (
              <g key={p.date || idx}>
                <circle cx={x} cy={y} r="3.5" fill="var(--background)" stroke="hsl(252, 82%, 58%)" strokeWidth="2" />
                <text x={x} y={y - 9} fill="currentColor" fillOpacity="0.7" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  {val}
                </text>
                <text x={x} y={height - 6} fill="currentColor" fillOpacity="0.5" fontSize="8" textAnchor="middle" fontFamily="monospace">
                  {String(p.date || "").slice(5)}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="text-[11px] text-muted-foreground">
          Cumulative registered user accounts over the last 30 days (UTC).
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {stats.systemNotice && (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-300 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{stats.systemNotice.message}</span>
        </div>
      )}

      {/* Range Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(["24h", "7d", "30d", "all"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              disabled={loading}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                range === r
                  ? "bg-purple-600 text-white"
                  : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {r === "24h" ? "24h" : r === "7d" ? "7 Days" : r === "30d" ? "30 Days" : "All Time"}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground font-mono">
          Updated {stats.generatedAt ? new Date(stats.generatedAt).toLocaleTimeString() : "—"}
        </span>
      </div>

      {/* 4 Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            label: "Storage Consumed",
            value: `${((Number(stats.storageUsedBytes) || 0) / (1024 * 1024 * 1024)).toFixed(2)} GB`,
            desc: "Summed from user quota records",
            icon: Database,
            color: "text-zinc-400",
          },
          {
            label: "Today's Quota Burn",
            value: (Number(stats.creditsConsumedToday) || 0).toLocaleString(),
            desc: "Units recorded in analytics_daily",
            icon: TrendingUp,
            color: "text-emerald-500",
          },
          {
            label: "Today's AI Requests",
            value: (Number(stats.aiRequestsToday) || 0).toLocaleString(),
            desc: `${(Number(stats.aiCreditsConsumedToday) || 0).toLocaleString()} AI credits today`,
            icon: Sparkles,
            color: "text-purple-400",
          },
          {
            label: `Revenue (${range})`,
            value: formatRevenue(stats.revenueByCurrency, Number(stats.revenueSummary) || 0, stats.revenueCurrency || "INR"),
            desc: `${Number(stats.paidTransactions) || 0} paid · ${Number(stats.failedTransactions) || 0} failed`,
            icon: Globe,
            color: "text-blue-400",
          },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <GlassCard key={i} className="p-6 border-white/[0.04] bg-card/30 flex flex-col justify-between" hover={false}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{stat.label}</span>
                <Icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div>
                <h3 className="text-2xl font-black mt-4 text-foreground tracking-tight truncate" title={String(stat.value)}>
                  {stat.value}
                </h3>
                <p className="text-[10.5px] text-muted-foreground mt-1 leading-relaxed">{stat.desc}</p>
              </div>
            </GlassCard>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Growth Chart */}
        <GlassCard className="p-6 border-white/[0.04] bg-card/35 space-y-4 lg:col-span-2" hover={false}>
          <div className="flex justify-between items-center leading-none">
            <h4 className="text-xs font-black uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-purple-500" />
              User Registration Growth (Last 30 Days)
            </h4>
          </div>
          {renderGrowthChart()}
        </GlassCard>

        {/* Funnel Conversions */}
        <GlassCard className="p-6 border-white/[0.04] bg-card/35 space-y-4" hover={false}>
          <h4 className="text-xs font-black uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-purple-500" />
            Conversion Funnel
          </h4>

          <div className="space-y-4 pt-2 text-xs font-semibold">
            {(charts.conversionFunnel || []).length === 0 ? (
              <div className="py-6 text-center text-muted-foreground">No funnel data yet.</div>
            ) : (
              charts.conversionFunnel.map((step: any, idx: number) => {
                const colors = ["bg-purple-500", "bg-indigo-500", "bg-pink-500"];
                const pct = Number.isFinite(Number(step.percent)) ? Math.max(0, Math.min(100, Number(step.percent))) : 0;
                return (
                  <div key={step.name || idx} className="space-y-1.5">
                    <div className="flex justify-between text-xs leading-none">
                      <span className="text-foreground">{step.name}</span>
                      <span className="text-muted-foreground font-mono">{Number(step.count || 0).toLocaleString()} users</span>
                    </div>
                    <div className="h-4 bg-muted/65 rounded-lg overflow-hidden relative">
                      <div className={`h-full ${colors[idx % colors.length]} rounded-lg transition-all`} style={{ width: `${pct}%` }} />
                      <span className="absolute inset-0 flex items-center pl-2 text-[9px] font-black uppercase tracking-wider text-foreground mix-blend-normal">
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top Tools Popularity */}
        <GlassCard className="p-6 border-white/[0.04] bg-card/35 space-y-4" hover={false}>
          <h4 className="text-xs font-black uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-purple-500" />
            Top Executed Tools ({range})
          </h4>

          <div className="space-y-3 pt-2 text-xs">
            {(stats.topTools || []).map((tool: any, idx: number) => (
              <div key={tool.toolId || idx} className="flex justify-between items-center border-b border-border/40 pb-2 font-semibold">
                <span className="text-foreground truncate pr-2">{tool.name}</span>
                <span className="text-muted-foreground font-mono bg-muted px-2.5 py-0.5 rounded-md text-[10px] font-bold shrink-0">
                  {Number(tool.count ?? tool.executions ?? 0).toLocaleString()} calls
                </span>
              </div>
            ))}
            {(!stats.topTools || stats.topTools.length === 0) && (
              <div className="text-center text-muted-foreground py-4">No tool calls recorded in this range.</div>
            )}
          </div>
        </GlassCard>

        {/* Top Countries */}
        <GlassCard className="p-6 border-white/[0.04] bg-card/35 space-y-4" hover={false}>
          <h4 className="text-xs font-black uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
            <Globe className="h-4 w-4 text-purple-500" />
            Recorded Countries Distribution
          </h4>

          <div className="space-y-3 pt-2 text-xs">
            {(stats.topCountries || []).map((c: any, idx: number) => (
              <div key={c.country || idx} className="flex justify-between items-center border-b border-border/40 pb-2 font-semibold">
                <span className="text-foreground">{c.country}</span>
                <span className="text-muted-foreground font-mono bg-muted px-2.5 py-0.5 rounded-md text-[10px] font-bold">
                  {Number(c.count || 0).toLocaleString()} users
                </span>
              </div>
            ))}
            {(!stats.topCountries || stats.topCountries.length === 0) && (
              <div className="text-center text-muted-foreground py-4">No country data recorded on user profiles yet.</div>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
