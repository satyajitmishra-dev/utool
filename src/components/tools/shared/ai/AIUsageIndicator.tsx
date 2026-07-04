"use client";

import React from "react";
import { Coins, HelpCircle } from "lucide-react";
import { useAIQuota } from "@/lib/ai/hooks";

interface AIUsageIndicatorProps {
  toolId: string;
  customCost?: number;
}

export function AIUsageIndicator({ toolId, customCost }: AIUsageIndicatorProps) {
  const { cost, remaining, isUnlimited } = useAIQuota(toolId);
  const activeCost = typeof customCost === "number" ? customCost : cost;

  const isLow = typeof remaining === "number" && remaining < activeCost && !isUnlimited;

  return (
    <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-muted border border-border text-muted-foreground">
      <Coins className="h-3.5 w-3.5 text-primary" />
      <span>
        Cost: <span className="text-foreground">{activeCost}</span> credits
      </span>
      <span className="text-border">|</span>
      <span>
        Remaining:{" "}
        <span className={isLow ? "text-error font-bold" : "text-foreground"}>
          {isUnlimited ? "Unlimited" : remaining}
        </span>
      </span>
      {isLow && (
        <span className="text-error text-[10px] animate-pulse">
          (Credits low)
        </span>
      )}
    </div>
  );
}
