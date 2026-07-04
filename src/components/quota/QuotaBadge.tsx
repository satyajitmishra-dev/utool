"use client";

import React from "react";
import { useQuota } from "@/lib/quota/quota-hooks";
import { Sparkles, Crown, Zap, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function QuotaBadge({ toolSlug }: { toolSlug?: string }) {
  const { status, loading } = useQuota();

  if (loading) {
    return (
      <div className="h-7 w-24 animate-pulse rounded-full bg-neutral-800" />
    );
  }

  const isGuest = status.tier === "guest";
  const isFree = status.tier === "free";
  const isPremium = !isGuest && !isFree;

  // If a tool slug is provided, we can tailor the badge to the specific resource type
  // Default to daily_uses
  const resourceType = toolSlug && status.toolCosts?.[toolSlug]?.resource === "ai_credits" ? "ai_credits" : "daily_uses";
  const balance = status.balances[resourceType] || { used: 0, limit: 5, unlimited: false };

  if (isPremium || balance.unlimited || balance.limit === "unlimited") {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/25 text-purple-400 text-xs font-bold shadow-[0_0_10px_rgba(168,85,247,0.15)] animate-in fade-in duration-300">
        <Crown className="h-3.5 w-3.5 fill-purple-400" />
        <span>Unlimited ♾️</span>
      </div>
    );
  }

  const limitVal = Number(balance.limit);
  const usedVal = balance.used;
  const remaining = Math.max(0, limitVal - usedVal);

  // Generate ASCII block progress bar (e.g. ████░░)
  const totalBlocks = 5;
  const filledBlocks = Math.round((usedVal / limitVal) * totalBlocks);
  const emptyBlocks = totalBlocks - filledBlocks;
  const barStr = "█".repeat(filledBlocks) + "░".repeat(emptyBlocks);

  // Styling based on remaining usage
  let borderClass = "border-neutral-800 bg-neutral-900/60 text-neutral-300";
  let dotClass = "bg-emerald-500";
  
  if (remaining === 1) {
    borderClass = "border-amber-500/30 bg-amber-500/5 text-amber-400";
    dotClass = "bg-amber-400 animate-ping";
  } else if (remaining === 0) {
    borderClass = "border-red-500/30 bg-red-500/5 text-red-400";
    dotClass = "bg-red-400";
  }

  const label = resourceType === "ai_credits" ? "AI Credits" : "Uses";

  return (
    <div className={`inline-flex items-center gap-2.5 px-3 py-1 rounded-xl border text-xs font-mono font-semibold transition-colors duration-300 ${borderClass}`}>
      <span className="flex h-1.5 w-1.5 rounded-full relative">
        <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${dotClass}`}></span>
        <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${dotClass}`}></span>
      </span>
      <span className="hidden sm:inline text-[10px] text-neutral-500 tracking-wider font-sans uppercase">Today:</span>
      <span className="hidden md:inline text-neutral-400">{barStr}</span>
      <span>
        {remaining} / {limitVal} {label}
      </span>
      {remaining === 1 && (
        <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
      )}
    </div>
  );
}
