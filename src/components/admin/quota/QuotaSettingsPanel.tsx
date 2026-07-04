"use client";

import React, { useState, useEffect } from "react";
import { useQuota } from "@/lib/quota/quota-hooks";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Save, RefreshCw, Shield, Sliders, Settings } from "lucide-react";
import { QuotaLimitSettings, QuotaResourceType, QuotaTier } from "@/lib/quota/quota-types";

export function QuotaSettingsPanel() {
  const { refresh: refreshUserQuota } = useQuota();
  const [settings, setSettings] = useState<QuotaLimitSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/quota");
      if (!res.ok) throw new Error("Failed to fetch limits configuration");
      const data = await res.json();
      setSettings({
        limits: data.limits || {},
        toolCosts: data.toolCosts || {},
        quotaDisabled: data.quotaDisabled || false,
        maintenanceMode: data.maintenanceMode || false,
      } as any);
    } catch (e: any) {
      toast.error("Error loading quota settings: " + e.message);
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
        const errorText = await res.text();
        throw new Error(errorText || "Save request failed");
      }

      toast.success("Quota configurations saved successfully.", { id: toastId });
      await refreshUserQuota(); // Sync current client-side state
    } catch (e: any) {
      console.error("[Quota settings save] Error:", e);
      toast.error("Failed to save changes: " + e.message, { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  const updateLimit = (tier: string, resource: string, value: string) => {
    if (!settings) return;
    const numVal = value.trim().toLowerCase() === "unlimited" ? "unlimited" : parseInt(value) || 0;
    
    setSettings((prev: any) => ({
      ...prev,
      limits: {
        ...prev.limits,
        [tier]: {
          ...prev.limits[tier],
          [resource]: numVal,
        },
      },
    }));
  };

  const updateToolCost = (toolSlug: string, field: "resource" | "cost", value: any) => {
    if (!settings) return;
    const finalVal = field === "cost" ? (parseInt(value) || 0) : value;

    setSettings((prev: any) => ({
      ...prev,
      toolCosts: {
        ...prev.toolCosts,
        [toolSlug]: {
          ...(prev.toolCosts[toolSlug] || { resource: "daily_uses", cost: 1 }),
          [field]: finalVal,
        },
      },
    }));
  };

  const addCustomTool = (toolSlug: string) => {
    if (!settings || !toolSlug.trim()) return;
    setSettings((prev: any) => ({
      ...prev,
      toolCosts: {
        ...prev.toolCosts,
        [toolSlug.trim()]: { resource: "daily_uses", cost: 1 },
      },
    }));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <RefreshCw className="h-8 w-8 text-purple-500 animate-spin" />
        <span className="text-sm font-bold text-muted-foreground">Loading system quota configuration...</span>
      </div>
    );
  }

  if (!settings) return null;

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
            <p className="text-xs text-muted-foreground">Changes propagate instantly across Redis cache and Firestore databases.</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Button
            variant="outline"
            onClick={fetchSettings}
            disabled={saving}
            className="w-full md:w-auto text-xs"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Reload Config
          </Button>

          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full md:w-auto text-xs bg-purple-600 hover:bg-purple-700 text-white font-bold"
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            Save Configuration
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
                <th className="pb-3">Storage footprint (Bytes)</th>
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
            id="new-tool-slug"
            type="text"
            placeholder="Add tool slug (e.g. text-summarizer)"
            className="h-9 text-xs bg-background border-border text-foreground"
          />
          <Button
            onClick={() => {
              const val = (document.getElementById("new-tool-slug") as HTMLInputElement)?.value;
              if (val) {
                addCustomTool(val);
                (document.getElementById("new-tool-slug") as HTMLInputElement).value = "";
              }
            }}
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
