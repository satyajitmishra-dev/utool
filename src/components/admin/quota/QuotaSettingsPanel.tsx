"use client";

import React, { useState, useEffect } from "react";
import { useQuota } from "@/lib/quota/quota-hooks";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Save, RefreshCw, Shield, Sliders, Settings, AlertTriangle, RotateCcw } from "lucide-react";
import { QuotaLimitSettings, QuotaTier } from "@/lib/quota/quota-types";

export function QuotaSettingsPanel() {
  const { refresh: refreshUserQuota } = useQuota();
  const [settings, setSettings] = useState<QuotaLimitSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resettingAll, setResettingAll] = useState(false);
  const [newSlug, setNewSlug] = useState("");

  const fetchSettings = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/quota", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.databaseQuotaExceeded || !data.limits) {
        setLoadError(
          data.databaseQuotaExceeded
            ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Live limits cannot be loaded or edited right now."
            : "Quota limit matrix was not returned by /api/quota."
        );
        setSettings(null);
        return;
      }
      setSettings({
        limits: data.limits || {},
        toolCosts: data.toolCosts || {},
        quotaDisabled: Boolean(data.quotaDisabled),
        maintenanceMode: Boolean(data.maintenanceMode),
        manualResetTime: data.manualResetTime || null,
      });
    } catch (e: any) {
      const msg = e?.message || "Failed to fetch limits configuration";
      setLoadError(msg);
      toast.error("Error loading quota settings: " + msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    const toastId = toast.loading("Saving configuration changes...");
    try {
      const res = await fetch("/api/quota/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_settings",
          limits: settings.limits,
          toolCosts: settings.toolCosts,
          quotaDisabled: settings.quotaDisabled,
          maintenanceMode: settings.maintenanceMode,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || `HTTP ${res.status}`);
      }

      toast.success("Quota configurations saved and audited.", { id: toastId });
      await refreshUserQuota();
      await fetchSettings();
    } catch (e: any) {
      toast.error("Failed to save changes: " + e.message, { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  const handleGlobalReset = async () => {
    if (!confirm("Trigger a global daily quota reset for all users? Active daily counters will reset to 0 on next check.")) {
      return;
    }
    setResettingAll(true);
    try {
      const res = await fetch("/api/quota/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_all" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Global reset failed");
      toast.success("Global quota reset signal recorded.");
      await refreshUserQuota();
      await fetchSettings();
    } catch (err: any) {
      toast.error(err.message || "Failed to trigger global reset");
    } finally {
      setResettingAll(false);
    }
  };

  const updateLimit = (tier: string, resource: string, value: string) => {
    if (!settings) return;
    const trimmed = value.trim().toLowerCase();
    const parsedVal: number | "unlimited" =
      trimmed === "unlimited" ? "unlimited" : Math.max(0, parseInt(trimmed, 10) || 0);

    setSettings((prev) =>
      prev
        ? {
            ...prev,
            limits: {
              ...prev.limits,
              [tier]: {
                ...(prev.limits as any)[tier],
                [resource]: parsedVal,
              },
            },
          }
        : prev
    );
  };

  const updateToolCost = (toolSlug: string, field: "resource" | "cost", value: any) => {
    if (!settings) return;
    const finalVal = field === "cost" ? Math.max(1, parseInt(value, 10) || 1) : value;

    setSettings((prev) =>
      prev
        ? {
            ...prev,
            toolCosts: {
              ...prev.toolCosts,
              [toolSlug]: {
                ...(prev.toolCosts[toolSlug] || { resource: "daily_uses", cost: 1 }),
                [field]: finalVal,
              },
            },
          }
        : prev
    );
  };

  const addCustomTool = () => {
    const clean = newSlug.trim().toLowerCase();
    if (!settings || !clean) return;
    setSettings((prev) =>
      prev
        ? {
            ...prev,
            toolCosts: {
              ...prev.toolCosts,
              [clean]: { resource: "daily_uses", cost: 1 },
            },
          }
        : prev
    );
    setNewSlug("");
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <RefreshCw className="h-8 w-8 text-purple-500 animate-spin" />
        <span className="text-sm font-bold text-muted-foreground">Loading system quota configuration...</span>
      </div>
    );
  }

  if (loadError || !settings) {
    return (
      <GlassCard className="p-8 border-amber-500/30 bg-amber-500/10 flex flex-col items-center gap-3 text-center" hover={false}>
        <AlertTriangle className="h-7 w-7 text-amber-400" />
        <p className="text-sm font-bold text-foreground">{loadError || "Unable to load quota settings"}</p>
        <Button variant="outline" size="sm" onClick={fetchSettings}>
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Retry
        </Button>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Settings Action Header */}
      <GlassCard className="p-6 border-border bg-card/30 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-500">
            <Settings className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <h4 className="text-sm font-black text-foreground uppercase tracking-wider">Dynamic Quota Control Matrix</h4>
            <p className="text-xs text-muted-foreground">
              Backed by Firestore <code className="font-mono">system_settings/quota_limits</code> and cached in Redis.
              {settings.manualResetTime && (
                <span className="ml-2">
                  Last global reset: <strong className="text-foreground">{new Date(settings.manualResetTime).toLocaleString()}</strong>
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <Button
            variant="outline"
            onClick={handleGlobalReset}
            disabled={resettingAll || saving}
            className="text-xs"
          >
            <RotateCcw className={`mr-1.5 h-3.5 w-3.5 ${resettingAll ? "animate-spin" : ""}`} />
            Reset All Daily
          </Button>

          <Button
            variant="outline"
            onClick={fetchSettings}
            disabled={saving}
            className="text-xs"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Reload
          </Button>

          <Button
            onClick={handleSave}
            disabled={saving}
            className="text-xs bg-purple-600 hover:bg-purple-700 text-white font-bold"
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Configuration"}
          </Button>
        </div>
      </GlassCard>

      {/* Global Status Flags */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GlassCard className="p-6 border-border bg-card/30 space-y-4" hover={false}>
          <div className="flex items-center justify-between">
            <div className="space-y-1 flex-1 pr-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-foreground">Disable Daily Quotas</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">Grant unlimited access system-wide. Quotas will not block any executions.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.quotaDisabled}
                onChange={(e) => setSettings({ ...settings, quotaDisabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>
        </GlassCard>

        <GlassCard className="p-6 border-border bg-card/30 space-y-4" hover={false}>
          <div className="flex items-center justify-between">
            <div className="space-y-1 flex-1 pr-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-foreground">Global Maintenance Mode</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">Halts all tools processing. Users will see a maintenance dialog.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.maintenanceMode}
                onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
            </label>
          </div>
        </GlassCard>
      </div>

      {/* Tier Quota Limits Editor */}
      <GlassCard className="p-6 border-border bg-card/30 space-y-6" hover={false}>
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-purple-400" />
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground">Subscription Tier Allowances</h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border text-muted-foreground font-bold uppercase tracking-wider">
                <th className="pb-3">Subscription Tier</th>
                <th className="pb-3">Daily Tool Uses</th>
                <th className="pb-3">AI Credits</th>
                <th className="pb-3">Storage (Bytes)</th>
                <th className="pb-3">API Limit (Req/Day)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(Object.keys(settings.limits) as QuotaTier[]).map((tier) => {
                const tierLimits = settings.limits[tier] || {};
                return (
                  <tr key={tier} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 font-bold text-foreground uppercase">{tier}</td>
                    <td className="py-2">
                      <Input
                        type="text"
                        value={tierLimits.daily_uses ?? ""}
                        onChange={(e) => updateLimit(tier, "daily_uses", e.target.value)}
                        className="h-8 w-24 text-xs font-mono bg-background border-border text-foreground"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        type="text"
                        value={tierLimits.ai_credits ?? ""}
                        onChange={(e) => updateLimit(tier, "ai_credits", e.target.value)}
                        className="h-8 w-24 text-xs font-mono bg-background border-border text-foreground"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        type="text"
                        value={tierLimits.storage_bytes ?? ""}
                        onChange={(e) => updateLimit(tier, "storage_bytes", e.target.value)}
                        className="h-8 w-32 text-xs font-mono bg-background border-border text-foreground"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        type="text"
                        value={tierLimits.api_calls ?? ""}
                        onChange={(e) => updateLimit(tier, "api_calls", e.target.value)}
                        className="h-8 w-24 text-xs font-mono bg-background border-border text-foreground"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Tool Costs Editor */}
      <GlassCard className="p-6 border-border bg-card/30 space-y-6" hover={false}>
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-purple-400" />
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground">Resource Consumption per Tool</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          {Object.entries(settings.toolCosts).map(([toolSlug, costObj]) => (
            <div key={toolSlug} className="flex items-center justify-between border-b border-border/40 pb-2">
              <span className="text-xs font-mono text-foreground/80 font-bold tracking-tight">{toolSlug}</span>
              <div className="flex items-center gap-3">
                <select
                  value={costObj.resource}
                  onChange={(e) => updateToolCost(toolSlug, "resource", e.target.value)}
                  className="h-8 rounded-lg bg-background border border-border text-[11px] text-foreground font-semibold px-2 py-1 outline-none transition-colors"
                >
                  <option value="daily_uses">Daily Uses</option>
                  <option value="ai_credits">AI Credits</option>
                  <option value="api_calls">API Calls</option>
                </select>
                <Input
                  type="number"
                  value={costObj.cost}
                  min={1}
                  onChange={(e) => updateToolCost(toolSlug, "cost", e.target.value)}
                  className="h-8 w-16 text-xs font-mono text-center bg-background border-border text-foreground"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Add custom tool cost config */}
        <div className="pt-4 border-t border-border flex flex-col sm:flex-row gap-3">
          <Input
            type="text"
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value)}
            placeholder="Add tool slug (e.g. text-summarizer)"
            className="h-9 text-xs bg-background border-border text-foreground"
          />
          <Button
            onClick={addCustomTool}
            size="sm"
            variant="outline"
            className="border-border text-foreground hover:bg-muted"
          >
            Add Tool Override
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}
