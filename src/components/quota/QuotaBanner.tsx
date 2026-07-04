"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuota } from "@/lib/quota/quota-hooks";
import { useAuth } from "@/hooks/use-auth";
import { usePathname, useRouter } from "next/navigation";
import { Sparkles, AlertTriangle, X, WifiOff, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";

export function QuotaBanner({ toolSlug }: { toolSlug?: string }) {
  const { status, loading, isOnline } = useQuota();
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);

  // 1. OFFLINE BANNER (HIGHEST PRIORITY, NON-DISMISSIBLE FOR LOGGED-IN USERS)
  if (!isOnline && user) {
    return (
      <div className="border border-red-500/30 bg-red-500/5 text-red-400 rounded-2xl p-4 flex items-center gap-3 mb-6 shadow-sm animate-in fade-in duration-300">
        <WifiOff className="h-5 w-5 shrink-0" />
        <span className="text-sm font-medium">
          You're offline. Reconnect to continue using tools.
        </span>
      </div>
    );
  }

  if (loading || dismissed) return null;

  const isGuest = status.tier === "guest";
  const isFree = status.tier === "free";

  if (!isGuest && !isFree) return null; // Pro/Enterprise users don't need warning banners

  // Load resource details
  const resourceType = toolSlug && status.toolCosts?.[toolSlug]?.resource === "ai_credits" ? "ai_credits" : "daily_uses";
  const balance = status.balances[resourceType];
  if (!balance || balance.unlimited || balance.limit === "unlimited") return null;

  const limitVal = Number(balance.limit);
  const usedVal = balance.used;
  const remaining = Math.max(0, limitVal - usedVal);

  let bannerContent = null;

  if (isFree && remaining === 1) {
    bannerContent = {
      text: "Daily limit warning: You have only 1 free daily action remaining. Upgrade to Pro for unlimited conversions.",
      cta: "Get Unlimited Access",
      link: `/pricing?redirect=${encodeURIComponent(pathname)}`,
      icon: <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />,
      colorClass: "bg-amber-950/20 border-amber-900/30 text-amber-300",
    };
  } else if (isFree && remaining === 2) {
    bannerContent = {
      text: "Running lots of files? Upgrade to Pro for unlimited actions, high-speed rendering, and priority storage.",
      cta: "Upgrade to Pro",
      link: `/pricing?redirect=${encodeURIComponent(pathname)}`,
      icon: <Sparkles className="h-4 w-4 text-violet-400 shrink-0" />,
      colorClass: "bg-violet-950/20 border-violet-900/30 text-violet-300",
    };
  } else if (isGuest && remaining === 1) {
    bannerContent = {
      text: "You have 1 free guest use remaining today. Sign up for a free account to unlock 5 daily uses.",
      cta: "Sign Up Free",
      link: `/signup?redirect=${encodeURIComponent(pathname)}`,
      icon: <LogIn className="h-4 w-4 text-emerald-400 shrink-0" />,
      colorClass: "bg-emerald-950/20 border-emerald-900/30 text-emerald-300",
    };
  }

  if (!bannerContent) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`border rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 shadow-sm ${bannerContent.colorClass}`}
    >
      <div className="flex items-center gap-3">
        {bannerContent.icon}
        <span className="text-sm font-medium">{bannerContent.text}</span>
      </div>
      <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
        <Button
          size="sm"
          onClick={() => router.push(bannerContent!.link)}
          className="bg-white text-black hover:bg-neutral-200 text-xs py-1.5 h-8 font-semibold rounded-lg shadow-sm w-full sm:w-auto shrink-0"
        >
          {bannerContent.cta}
        </Button>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 text-current opacity-60 hover:opacity-100 transition-opacity shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
}
