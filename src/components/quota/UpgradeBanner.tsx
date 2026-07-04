"use client";

import React from "react";
import { useQuota } from "@/lib/quota/quota-hooks";
import { Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export function UpgradeBanner() {
  const { status, loading } = useQuota();
  const router = useRouter();

  if (loading) return null;
  
  const isPremium = status.tier !== "guest" && status.tier !== "free";
  if (isPremium) return null;

  return (
    <div className="relative border border-purple-500/20 bg-gradient-to-r from-purple-950/20 via-indigo-950/20 to-neutral-900/60 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden shadow-xl animate-in fade-in duration-300">
      {/* Decorative glows */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/10 rounded-full blur-[80px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none" />

      <div className="space-y-4 max-w-xl text-center md:text-left z-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/25 text-purple-400 text-xs font-bold uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5 fill-purple-400/20" />
          <span>Unlock Premium Access</span>
        </div>

        <div className="space-y-2">
          <h3 className="text-xl md:text-2xl font-black text-white leading-tight">
            Supercharge Your Workflow with UTool Pro
          </h3>
          <p className="text-sm text-neutral-400">
            Get unlimited tool conversions, 10x faster background removal, and advanced AI utilities without daily limit reset barriers.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 pt-1 text-xs text-neutral-300 font-medium">
          {["Unlimited conversions", "Premium AI tools", "Priority processing", "24/7 Support"].map((item, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-purple-400 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="shrink-0 z-10 w-full md:w-auto">
        <Button
          onClick={() => router.push("/pricing")}
          className="w-full md:w-auto bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white font-semibold h-12 px-6 rounded-xl flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(168,85,247,0.35)] transition-all border-0"
        >
          <span>Upgrade to Pro</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
