"use client";

import React from "react";
import { useQuota } from "@/lib/quota/quota-hooks";
import { GlassCard } from "@/components/ui/glass-card";
import { Progress } from "@/components/ui/progress";
import { Sparkles, Zap, HardDrive, ShieldAlert, Cpu } from "lucide-react";

export function QuotaCard() {
  const { status, loading } = useQuota();

  if (loading) {
    return (
      <div className="h-48 w-full animate-pulse rounded-2xl bg-neutral-800" />
    );
  }

  const { balances, tier } = status;
  const isPremium = tier !== "guest" && tier !== "free";

  // Helper to format bytes
  const formatBytes = (bytes: number | "unlimited") => {
    if (bytes === "unlimited") return "Unlimited";
    const gb = bytes / (1024 * 1024 * 1024);
    if (gb >= 1) return `${gb.toFixed(1)} GB`;
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(0)} MB`;
  };

  const getResourceDetails = (key: string, bal: any) => {
    const isUnlimited = bal.unlimited || bal.limit === "unlimited";
    const used = bal.used;
    const limit = bal.limit;

    switch (key) {
      case "daily_uses":
        return {
          title: "Daily Tool Uses",
          icon: <Zap className="h-5 w-5 text-amber-400" />,
          usedStr: `${used}`,
          limitStr: isUnlimited ? "Unlimited" : `${limit}`,
          percent: isUnlimited ? 0 : (used / Number(limit)) * 100,
          colorClass: "bg-amber-500",
        };
      case "ai_credits":
        return {
          title: "AI & Generation Credits",
          icon: <Cpu className="h-5 w-5 text-violet-400" />,
          usedStr: `${used}`,
          limitStr: isUnlimited ? "Unlimited" : `${limit}`,
          percent: isUnlimited ? 0 : (used / Number(limit)) * 100,
          colorClass: "bg-violet-500",
        };
      case "storage_bytes":
        return {
          title: "Premium Cloud Storage",
          icon: <HardDrive className="h-5 w-5 text-blue-400" />,
          usedStr: formatBytes(used),
          limitStr: formatBytes(limit),
          percent: isUnlimited ? 0 : (used / Number(limit)) * 100,
          colorClass: "bg-blue-500",
        };
      default:
        return {
          title: key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
          icon: <Sparkles className="h-5 w-5 text-neutral-400" />,
          usedStr: `${used}`,
          limitStr: isUnlimited ? "Unlimited" : `${limit}`,
          percent: isUnlimited ? 0 : (used / Number(limit)) * 100,
          colorClass: "bg-neutral-500",
        };
    }
  };

  return (
    <GlassCard className="p-6 md:p-8 bg-card/60 backdrop-blur-xl border border-border/80 shadow-xl space-y-6 relative overflow-hidden">
      {/* Decorative background gradients */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h3 className="text-lg font-extrabold text-white tracking-tight">Your Quota & Usage</h3>
          <p className="text-xs text-neutral-400">Current subscription tier: <span className="text-purple-400 font-bold uppercase">{tier}</span></p>
        </div>
        {isPremium && (
          <div className="px-3 py-1 text-[10px] font-bold text-purple-400 bg-purple-500/10 border border-purple-500/25 rounded-full uppercase tracking-wider">
            Premium Active
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {Object.entries(balances)
          .filter(([key]) => ["daily_uses", "ai_credits", "storage_bytes"].includes(key))
          .map(([key, bal]) => {
            const details = getResourceDetails(key, bal);
            const isUnlimited = bal.unlimited || bal.limit === "unlimited";
            return (
              <div key={key} className="space-y-3 p-4 rounded-2xl border border-neutral-800/40 bg-neutral-900/20 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      {details.icon}
                    </div>
                    <span className="text-sm font-semibold text-neutral-300">{details.title}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-white">
                      {details.usedStr} <span className="text-neutral-500 font-normal">/ {details.limitStr}</span>
                    </div>
                  </div>
                </div>

                {!isUnlimited ? (
                  <div className="space-y-1">
                    <div className="h-2 w-full bg-neutral-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${details.colorClass}`} 
                        style={{ width: `${details.percent}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] text-neutral-500">
                      <span>{details.percent.toFixed(0)}% Used</span>
                      <span>{100 - details.percent >= 0 ? (100 - details.percent).toFixed(0) : 0}% Free</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 py-1 text-[10px] text-purple-400/90 font-medium">
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span>Enjoy unlimited access. No restrictions apply.</span>
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </GlassCard>
  );
}
