"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Sliders,
  TrendingUp,
  Activity,
  Percent,
  Save,
  Settings,
  AlertOctagon,
  Eye,
  RefreshCw,
  Tv,
  AlertTriangle,
  MousePointerClick,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { GlobalAdConfig, AdProviderType } from "@/lib/ads/types";
import type { RealAdAnalyticsPayload } from "@/app/api/admin/ads/route";

export function AdminAdsDashboard() {
  const [activeTab, setActiveTab] = useState<"analytics" | "global" | "placements">("analytics");
  const [config, setConfig] = useState<GlobalAdConfig | null>(null);
  const [configExistsInDb, setConfigExistsInDb] = useState(true);
  const [analytics, setAnalytics] = useState<RealAdAnalyticsPayload | null>(null);
  const [systemNotice, setSystemNotice] = useState<{ type: string; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/ads", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        setConfigExistsInDb(Boolean(data.configExistsInDb));
        setAnalytics(data.analytics);
        setSystemNotice(data.systemNotice || null);
      } else {
        throw new Error(data.error || "Invalid response");
      }
    } catch (err: any) {
      toast.error("Failed to fetch advertisement settings: " + (err?.message || "Network error"));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async () => {
    if (!config) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/ads", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setConfig(data.config);
      setConfigExistsInDb(true);
      toast.success("Monetization configuration saved to Firestore and audited.");
    } catch (err: any) {
      toast.error(err.message || "Failed to save changes.");
    } finally {
      setIsSaving(false);
    }
  };

  const updatePlacement = (
    id: string,
    key: "enabled" | "adUnitId" | "mobile" | "tablet" | "desktop" | "mobileSize" | "tabletSize" | "desktopSize",
    value: any
  ) => {
    if (!config) return;
    const currentPl = config.placements[id];
    if (!currentPl) return;

    const updatedPl = { ...currentPl };
    if (key === "enabled") updatedPl.enabled = value as boolean;
    if (key === "adUnitId") updatedPl.adUnitId = value as string;
    if (key === "mobile" || key === "tablet" || key === "desktop") {
      updatedPl.devices = { ...updatedPl.devices, [key]: value as boolean };
    }
    if (key === "mobileSize" || key === "tabletSize" || key === "desktopSize") {
      const dev = key.replace("Size", "") as "mobile" | "tablet" | "desktop";
      updatedPl.sizes = { ...updatedPl.sizes, [dev]: value as string };
    }

    setConfig({
      ...config,
      placements: { ...config.placements, [id]: updatedPl },
    });
  };

  if (isLoading || !config || !analytics) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <RefreshCw className="h-8 w-8 text-primary animate-spin" />
        <p className="text-xs text-muted-foreground font-semibold">Loading live ad config and telemetry…</p>
      </div>
    );
  }

  const maxImpressions = Math.max(...analytics.history.map((h) => h.impressions), 1);
  const chartPoints = analytics.history
    .map((h, i) => {
      const x = (i / Math.max(analytics.history.length - 1, 1)) * 100;
      const y = 76 - (h.impressions / maxImpressions) * 58;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="py-8 px-6 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-6">
        <div className="space-y-1 text-left">
          <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2.5">
            <Tv className="h-7 w-7 text-primary" /> Monetization Control Center
          </h1>
          <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
            Live Firestore <code className="font-mono">settings/adConfig</code> management and tracked <code className="font-mono">ad_events</code> telemetry.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={loadData}
            variant="outline"
            className="h-10 rounded-xl bg-transparent border-border hover:bg-muted text-xs font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Reload
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold flex items-center gap-2 px-5"
          >
            <Save className="h-4 w-4" /> {isSaving ? "Saving..." : "Save Config"}
          </Button>
        </div>
      </div>

      {systemNotice && (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-300 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{systemNotice.message}</span>
        </div>
      )}

      {!configExistsInDb && (
        <div className="p-4 rounded-2xl border border-blue-500/30 bg-blue-500/10 text-xs text-blue-300">
          No <code className="font-mono">settings/adConfig</code> document exists in Firestore yet. Showing defaults — click <strong>Save Config</strong> to persist.
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-border pb-px overflow-x-auto">
        {[
          { id: "analytics", label: "Tracked Events (7d)", icon: Activity },
          { id: "global", label: "Global Settings", icon: Settings },
          { id: "placements", label: "Placements & Sizes", icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-3 border-b-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB: REAL TELEMETRY */}
      {activeTab === "analytics" && (
        <div className="space-y-6 text-left">
          <div className="p-4 rounded-2xl border border-border bg-card/40 text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              Actual earnings, RPM, and payouts are reported solely by Google AdSense and are not estimated locally. Below are real client-logged <code className="font-mono">ad_events</code> counts ({analytics.totalEventsScanned.toLocaleString()} events scanned{analytics.truncated ? ", capped" : ""}).
            </span>
            <a
              href="https://adsense.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-primary hover:underline shrink-0"
            >
              Open AdSense <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <GlassCard hover={false} className="p-5 bg-card/40 border border-border/80 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] uppercase font-bold tracking-wider">Tracked Impressions</span>
                <Eye className="h-4 w-4 text-blue-500" />
              </div>
              <span className="text-2xl font-black text-foreground">{analytics.impressions.toLocaleString()}</span>
              <span className="text-[10px] font-semibold flex items-center gap-1 text-muted-foreground">
                {analytics.wowImpressionsChangePercent !== null ? (
                  <>
                    <TrendingUp className="h-3 w-3 text-emerald-500" />
                    {analytics.wowImpressionsChangePercent >= 0 ? "+" : ""}
                    {analytics.wowImpressionsChangePercent}% vs prior 7d ({analytics.priorPeriodImpressions})
                  </>
                ) : (
                  "No prior 7d baseline yet"
                )}
              </span>
            </GlassCard>

            <GlassCard hover={false} className="p-5 bg-card/40 border border-border/80 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] uppercase font-bold tracking-wider">Tracked Clicks</span>
                <MousePointerClick className="h-4 w-4 text-emerald-500" />
              </div>
              <span className="text-2xl font-black text-foreground">{analytics.clicks.toLocaleString()}</span>
              <span className="text-[10px] text-muted-foreground font-semibold">
                {analytics.ctr !== null ? `${(analytics.ctr * 100).toFixed(2)}% tracked CTR` : "CTR requires impressions"}
              </span>
            </GlassCard>

            <GlassCard hover={false} className="p-5 bg-card/40 border border-border/80 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] uppercase font-bold tracking-wider">Fill Rate</span>
                <CheckCircle2 className="h-4 w-4 text-purple-500" />
              </div>
              <span className="text-2xl font-black text-foreground">
                {analytics.fillRate !== null ? `${(analytics.fillRate * 100).toFixed(1)}%` : "—"}
              </span>
              <span className="text-[10px] text-muted-foreground font-semibold">
                {analytics.filled} filled / {analytics.requested} requested
              </span>
            </GlassCard>

            <GlassCard hover={false} className="p-5 bg-card/40 border border-border/80 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] uppercase font-bold tracking-wider">Failed Loads</span>
                <Percent className="h-4 w-4 text-rose-500" />
              </div>
              <span className="text-2xl font-black text-foreground">{analytics.failed.toLocaleString()}</span>
              <span className="text-[10px] text-muted-foreground font-semibold">
                {analytics.loaded.toLocaleString()} loaded events
              </span>
            </GlassCard>
          </div>

          {/* 7-Day Impressions Chart */}
          <GlassCard hover={false} className="p-6 bg-card/25 border border-border/80">
            <h3 className="text-sm font-bold text-foreground mb-5">Tracked Impressions (Last 7 Days UTC)</h3>
            <div className="w-full h-44 relative">
              <svg className="w-full h-full" viewBox="0 0 100 80" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="20" x2="100" y2="20" stroke="currentColor" strokeOpacity="0.08" strokeWidth="0.5" />
                <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeOpacity="0.08" strokeWidth="0.5" />
                <line x1="0" y1="76" x2="100" y2="76" stroke="currentColor" strokeOpacity="0.15" strokeWidth="0.5" />
                <polyline fill="none" stroke="hsl(var(--primary))" strokeWidth="1.5" points={chartPoints} />
                <path d={`M 0,76 L ${chartPoints} L 100,76 Z`} fill="url(#chart-glow)" />
              </svg>
            </div>
            <div className="flex justify-between mt-2 pt-2 border-t border-border/50">
              {analytics.history.map((h) => (
                <div key={h.date} className="flex flex-col items-center">
                  <span className="text-[9px] text-muted-foreground font-bold uppercase">{h.date.slice(5)}</span>
                  <span className="text-[10px] text-foreground font-extrabold mt-0.5">{h.impressions}</span>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Breakdown Tables */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <GlassCard hover={false} className="p-6 bg-card/25 border border-border/80 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">By Placement</h3>
              {analytics.byPlacement.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">No placement events logged in last 7 days.</p>
              ) : (
                <div className="divide-y divide-border/40 text-xs">
                  {analytics.byPlacement.map((pl) => (
                    <div key={pl.placementId} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-foreground truncate">{pl.placementId}</span>
                      <span className="text-muted-foreground font-mono shrink-0">
                        {pl.impressions} imp · {pl.clicks} clk{pl.failed > 0 ? ` · ${pl.failed} fail` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            <GlassCard hover={false} className="p-6 bg-card/25 border border-border/80 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">By Device</h3>
              <div className="space-y-2.5 text-xs">
                {(["desktop", "mobile", "tablet"] as const).map((dev) => (
                  <div key={dev} className="flex items-center justify-between border-b border-border/40 pb-2">
                    <span className="capitalize font-semibold text-foreground">{dev}</span>
                    <span className="font-mono font-bold text-muted-foreground">{analytics.byDevice[dev].toLocaleString()} impressions</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* TAB: GLOBAL SETTINGS */}
      {activeTab === "global" && (
        <div className="space-y-6 text-left max-w-3xl">
          <GlassCard hover={false} className="p-8 bg-card/25 border border-border/80 space-y-6">
            <div className="flex justify-between items-center pb-6 border-b border-border/50">
              <div className="space-y-1 max-w-md">
                <h3 className="text-sm font-bold text-foreground">Global System Toggle</h3>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Turn advertisements ON/OFF system-wide. Paid tiers remain ad-free regardless of this switch.
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                className="h-5 w-10 appearance-none bg-muted rounded-full checked:bg-primary border border-border relative before:absolute before:h-4 before:w-4 before:rounded-full before:bg-card before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5.5 cursor-pointer"
              />
            </div>

            <div className="flex justify-between items-center p-4 rounded-2xl border border-red-500/20 bg-red-500/[0.04]">
              <div className="space-y-1 max-w-md">
                <h3 className="text-sm font-bold text-red-500 flex items-center gap-1.5">
                  <AlertOctagon className="h-4.5 w-4.5" /> Emergency Kill Switch
                </h3>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Disables all ad fetch operations immediately across the site.
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.emergencyKillSwitch}
                onChange={(e) => setConfig({ ...config, emergencyKillSwitch: e.target.checked })}
                className="h-5 w-10 appearance-none bg-muted rounded-full checked:bg-red-600 border border-border relative before:absolute before:h-4 before:w-4 before:rounded-full before:bg-card before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5.5 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Active Monetization Provider
                </label>
                <select
                  value={config.activeProvider}
                  onChange={(e) => setConfig({ ...config, activeProvider: e.target.value as AdProviderType })}
                  className="w-full h-10 px-4 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:border-primary"
                >
                  <option value="adsense">Google AdSense</option>
                  <option value="admanager">Google Ad Manager (GAM)</option>
                  <option value="medianet">Media.net Contextual</option>
                  <option value="custom">Custom HTML Ads</option>
                  <option value="affiliate">UTool Affiliate Cards</option>
                  <option value="sponsored">Sponsor Card Fallbacks</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Google AdSense Publisher ID
                </label>
                <input
                  type="text"
                  value={config.adsensePubId}
                  onChange={(e) => setConfig({ ...config, adsensePubId: e.target.value })}
                  placeholder="ca-pub-2223622075428956"
                  className="w-full h-10 px-4 rounded-xl bg-card border border-border text-xs text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Session Frequency Cap (Max Impressions)
                </label>
                <input
                  type="number"
                  value={config.frequencyCap}
                  onChange={(e) => setConfig({ ...config, frequencyCap: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                  className="w-full h-10 px-4 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Session Entry Delay (Seconds)
                </label>
                <input
                  type="number"
                  value={config.sessionMinDelay}
                  onChange={(e) => setConfig({ ...config, sessionMinDelay: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                  className="w-full h-10 px-4 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 pt-4 border-t border-border/50">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <label className="text-xs font-bold text-foreground block">Test Advertisements</label>
                  <span className="text-[10px] text-muted-foreground block">Keep OFF in production for AdSense compliance.</span>
                </div>
                <input
                  type="checkbox"
                  checked={config.testAds}
                  onChange={(e) => setConfig({ ...config, testAds: e.target.checked })}
                  className="h-4.5 w-9 appearance-none bg-muted rounded-full checked:bg-primary border border-border relative before:absolute before:h-3.5 before:w-3.5 before:rounded-full before:bg-card before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <label className="text-xs font-bold text-foreground block">Analytics Debug Mode</label>
                  <span className="text-[10px] text-muted-foreground block">Log events to client console.</span>
                </div>
                <input
                  type="checkbox"
                  checked={config.debugMode}
                  onChange={(e) => setConfig({ ...config, debugMode: e.target.checked })}
                  className="h-4.5 w-9 appearance-none bg-muted rounded-full checked:bg-primary border border-border relative before:absolute before:h-3.5 before:w-3.5 before:rounded-full before:bg-card before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5 cursor-pointer"
                />
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB: PLACEMENTS */}
      {activeTab === "placements" && (
        <div className="space-y-6 text-left">
          <GlassCard hover={false} className="bg-card/25 border border-border/80 overflow-hidden p-6">
            <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
              <Sliders className="h-4 w-4 text-primary" /> Placement Sizing Control
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-foreground text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                    <th className="py-4 px-3">Placement</th>
                    <th className="py-4 px-3">Active</th>
                    <th className="py-4 px-3">Devices Allowed</th>
                    <th className="py-4 px-3">Size Options</th>
                    <th className="py-4 px-3">AdSense Slot ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 font-medium">
                  {Object.values(config.placements).map((pl) => (
                    <tr key={pl.id} className="hover:bg-muted/30">
                      <td className="py-4 px-3 font-bold text-foreground">
                        <div className="flex flex-col">
                          <span>{pl.name}</span>
                          <span className="text-[10px] font-mono text-muted-foreground">{pl.id}</span>
                        </div>
                      </td>
                      <td className="py-4 px-3">
                        <input
                          type="checkbox"
                          checked={pl.enabled}
                          onChange={(e) => updatePlacement(pl.id, "enabled", e.target.checked)}
                          className="h-4 w-8 appearance-none bg-muted rounded-full checked:bg-primary border border-border relative before:absolute before:h-3 before:w-3 before:rounded-full before:bg-card before:top-0.5 before:left-0.5 before:transition-all checked:before:left-4.5 cursor-pointer"
                        />
                      </td>
                      <td className="py-4 px-3">
                        <div className="flex flex-col gap-1.5">
                          {(["mobile", "tablet", "desktop"] as const).map((d) => (
                            <label key={d} className="flex items-center gap-1.5 text-[11px] cursor-pointer text-foreground/80 hover:text-foreground">
                              <input
                                type="checkbox"
                                checked={pl.devices[d]}
                                onChange={(e) => updatePlacement(pl.id, d, e.target.checked)}
                                className="rounded border-border bg-card text-primary h-3.5 w-3.5"
                              />
                              <span className="capitalize">{d}</span>
                            </label>
                          ))}
                        </div>
                      </td>
                      <td className="py-4 px-3 space-y-1.5">
                        {(["mobile", "tablet", "desktop"] as const).map((d) => {
                          if (!pl.devices[d]) return null;
                          return (
                            <div key={d} className="flex items-center gap-2">
                              <span className="text-[10px] uppercase font-bold text-muted-foreground w-12">{d}:</span>
                              <input
                                type="text"
                                value={pl.sizes[d]}
                                onChange={(e) => updatePlacement(pl.id, `${d}Size` as any, e.target.value)}
                                placeholder="auto"
                                className="w-24 h-7 px-2 rounded-lg bg-card border border-border text-[11px] text-foreground focus:outline-none focus:border-primary"
                              />
                            </div>
                          );
                        })}
                      </td>
                      <td className="py-4 px-3">
                        <input
                          type="text"
                          value={pl.adUnitId || ""}
                          onChange={(e) => updatePlacement(pl.id, "adUnitId", e.target.value)}
                          placeholder="Numeric AdSense slot ID"
                          className="w-full h-8 px-3 rounded-lg bg-card border border-border text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
export default AdminAdsDashboard;
