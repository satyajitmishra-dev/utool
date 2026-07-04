"use client";

import React, { useState, useEffect } from "react";
import { QuotaCard } from "@/components/quota/QuotaCard";
import { UsageHistory } from "@/components/quota/UsageHistory";
import { UpgradeBanner } from "@/components/quota/UpgradeBanner";
import { useQuota } from "@/lib/quota/quota-hooks";
import { Clock, HelpCircle, Shield, AlertTriangle } from "lucide-react";
import { getSecondsUntilUTCMidnight } from "@/lib/quota/quota-utils";

export default function UserUsageDashboardPage() {
  const { status, loading, isOnline } = useQuota();
  const [countdown, setCountdown] = useState("");

  // Countdown timer to UTC Midnight reset
  useEffect(() => {
    const updateTimer = () => {
      const totalSeconds = getSecondsUntilUTCMidnight();
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      
      setCountdown(
        `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`
      );
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-500">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 border-b border-neutral-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-purple-400" />
            <h1 className="text-2xl font-black tracking-tight text-white">
              Usage & Resource Balances
            </h1>
          </div>
          <p className="text-sm text-neutral-400">
            Monitor credits consumption, lifetime actions, and resource allocations.
          </p>
        </div>

        {/* UTC Reset countdown card */}
        <div className="flex items-center gap-3 px-4 py-2 bg-neutral-900/50 border border-neutral-800 rounded-2xl w-fit">
          <Clock className="h-4 w-4 text-purple-400 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider">Daily reset in</span>
            <span className="text-sm font-mono font-black text-white">{countdown || "Calculating..."}</span>
          </div>
        </div>
      </div>

      {/* Offline Status Alert */}
      {!isOnline && (
        <div className="border border-red-500/20 bg-red-500/5 text-red-400 rounded-2xl p-4 flex items-center gap-3 shadow-md">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p className="text-sm font-medium">
            You're currently offline. Connection is required to sync new actions.
          </p>
        </div>
      )}

      {/* Quotas & Balances Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-extrabold text-white pl-1">Resource Allocations</h3>
        <QuotaCard />
      </div>

      {/* Usage Timeline Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-extrabold text-white pl-1">Recent Activity</h3>
          <UsageHistory />
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-extrabold text-white pl-1">Quick Help</h3>
          <div className="border border-neutral-800 bg-neutral-950/40 rounded-3xl p-6 space-y-4 text-xs text-neutral-400">
            <div className="space-y-2">
              <h4 className="font-bold text-white flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-purple-400" />
                How do daily quotas reset?
              </h4>
              <p className="leading-relaxed">
                All daily limits reset automatically at 00:00 UTC (Universal Time Coordinated). Check the countdown timer on the top right for your local equivalent.
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-bold text-white flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-purple-400" />
                What counts towards my quota?
              </h4>
              <p className="leading-relaxed">
                Only successful tool executions increment usage. If processing crashes, fails validation, gets cancelled, or fails to download, no credits are deducted.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-white flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-purple-400" />
                What are AI Credits?
              </h4>
              <p className="leading-relaxed">
                Advanced features (like speech-to-text, subtitle generators, and background removers) utilize remote models and consume variable AI credits based on processor costs.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Upgrade Banner Promotion */}
      <UpgradeBanner />
    </div>
  );
}
