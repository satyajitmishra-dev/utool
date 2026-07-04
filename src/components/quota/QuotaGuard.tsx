"use client";

import React from "react";
import { useQuota } from "@/lib/quota/quota-hooks";
import { Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface QuotaGuardProps {
  toolSlug: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function QuotaGuard({ toolSlug, children, fallback }: QuotaGuardProps) {
  const { checkQuota, canUse, setShowLimitModal, setLimitModalToolSlug } = useQuota();
  
  const allowed = canUse(toolSlug);

  if (allowed) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  const handleOpenLimitModal = () => {
    setLimitModalToolSlug(toolSlug);
    setShowLimitModal(true);
  };

  return (
    <div className="relative border border-neutral-800 rounded-3xl p-8 bg-neutral-950/40 backdrop-blur-md text-center max-w-md mx-auto space-y-5 animate-in fade-in duration-300">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-400 mx-auto">
        <Lock className="h-5 w-5" />
      </div>

      <div className="space-y-1">
        <h4 className="text-md font-bold text-white">Daily Quota Reached</h4>
        <p className="text-xs text-neutral-400 leading-relaxed">
          You've used all of your daily actions for today. Upgrade to Pro for unlimited access to this tool.
        </p>
      </div>

      <Button
        onClick={handleOpenLimitModal}
        size="sm"
        className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-95 text-white text-xs font-semibold rounded-lg shadow-md"
      >
        <Sparkles className="mr-1.5 h-3.5 w-3.5 fill-white/10" />
        Unlock Tool Limits
      </Button>
    </div>
  );
}
