"use client";

import React from "react";
import { useQuota } from "@/lib/quota/quota-hooks";
import { Crown, Sparkles } from "lucide-react";

interface QuotaRingProps {
  toolSlug?: string;
  size?: number;
  strokeWidth?: number;
}

export function QuotaRing({ toolSlug, size = 64, strokeWidth = 5 }: QuotaRingProps) {
  const { status, loading } = useQuota();

  if (loading) {
    return (
      <div 
        style={{ width: size, height: size }} 
        className="animate-pulse rounded-full border-4 border-neutral-800" 
      />
    );
  }

  const resourceType = toolSlug && status.toolCosts?.[toolSlug]?.resource === "ai_credits" ? "ai_credits" : "daily_uses";
  const balance = status.balances[resourceType] || { used: 0, limit: 5, unlimited: false };
  const isUnlimited = balance.unlimited || balance.limit === "unlimited";

  const limitVal = Number(balance.limit);
  const usedVal = balance.used;
  const remaining = Math.max(0, limitVal - usedVal);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Percentage of usage (capped at 100)
  const percentage = isUnlimited ? 0 : Math.min(100, (usedVal / limitVal) * 100);
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  // Determine stroke color
  let strokeColor = "stroke-emerald-500";
  let glowColor = "rgba(16, 185, 129, 0.15)";
  
  if (isUnlimited) {
    strokeColor = "stroke-purple-500";
    glowColor = "rgba(168, 85, 247, 0.2)";
  } else if (remaining === 1) {
    strokeColor = "stroke-amber-500";
    glowColor = "rgba(245, 158, 11, 0.2)";
  } else if (remaining === 0) {
    strokeColor = "stroke-red-500";
    glowColor = "rgba(239, 68, 68, 0.2)";
  }

  return (
    <div 
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* Background shadow glow */}
      <div 
        className="absolute inset-0 rounded-full blur-[8px] transition-colors duration-500" 
        style={{ backgroundColor: glowColor }}
      />

      <svg 
        width={size} 
        height={size} 
        className="transform -rotate-90 overflow-visible"
      >
        {/* Track circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          className="stroke-neutral-800"
          strokeWidth={strokeWidth}
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          className={`transition-all duration-500 ease-out ${strokeColor}`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={isUnlimited ? 0 : strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center font-sans">
        {isUnlimited ? (
          <Crown className="h-4 w-4 text-purple-400 fill-purple-400/20" />
        ) : (
          <div className="flex flex-col items-center leading-none">
            <span className="text-sm font-black text-white">{remaining}</span>
            <span className="text-[7px] font-bold text-neutral-500 uppercase tracking-widest">Left</span>
          </div>
        )}
      </div>
    </div>
  );
}
