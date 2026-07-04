"use client";

import React from "react";
import { Sparkles, Coins, ArrowUpRight } from "lucide-react";
import { useAIQuota } from "@/lib/ai/hooks";

interface AIQuotaProps {
  toolId?: string;
  onUpgradeClick?: () => void;
}

export function AIQuota({ toolId, onUpgradeClick }: AIQuotaProps) {
  const { quotaStatus, remaining, isUnlimited } = useAIQuota(toolId);

  const tier = quotaStatus?.tier || "guest";
  const rawBalances = (quotaStatus?.balances || {}) as any;
  const aiCreditsBalance = rawBalances.ai_credits || { used: 0, limit: 0 };
  const used = aiCreditsBalance.used;
  const limit = aiCreditsBalance.limit;

  let remainingValue: number | "unlimited" = "unlimited";
  if (!isUnlimited && typeof limit === "number") {
    remainingValue = Math.max(0, limit - used);
  }

  const remNum = typeof remainingValue === "number" ? remainingValue : 0;
  const isLow = typeof remainingValue === "number" && remainingValue <= 5;

  return (
    <div className="p-4 border border-border bg-card rounded-2xl space-y-3.5 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary/10 rounded-lg text-primary">
            <Coins className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-foreground capitalize">
              {tier} Account
            </div>
            <div className="text-[10px] text-muted-foreground">Credit balance limits</div>
          </div>
        </div>

        {tier !== "pro" && tier !== "enterprise" && (
          <button
            type="button"
            onClick={onUpgradeClick}
            className="flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary-hover transition-colors duration-150"
          >
            Upgrade <ArrowUpRight className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-muted-foreground">AI Platform Credits</span>
          <span className="text-foreground">
            {isUnlimited ? "Unlimited" : `${remainingValue} / ${limit} remaining`}
          </span>
        </div>

        {!isUnlimited && typeof limit === "number" && limit > 0 && (
          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isLow ? "bg-error" : "bg-primary"
              }`}
              style={{ width: `${Math.min(100, (remNum / limit) * 100)}%` }}
            />
          </div>
        )}
      </div>

      {isLow && tier !== "pro" && (
        <div className="p-2.5 bg-warning/5 border border-warning/20 rounded-xl flex items-start gap-2">
          <Sparkles className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <p className="text-[10px] text-warning font-semibold leading-relaxed">
            Running low on credits. Pro tier gets unlimited credits, faster responses, and access to premium models.
          </p>
        </div>
      )}
    </div>
  );
}
