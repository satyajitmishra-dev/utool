"use client";

import React from "react";
import { GlassCard } from "@/components/ui/glass-card";

export function ImageSkeleton() {
  return (
    <div className="space-y-6 w-full animate-pulse" role="status" aria-label="Loading image workspace">
      <GlassCard className="p-8 md:p-12 border border-border/50 bg-card/40 backdrop-blur-xl">
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-muted/60" />
          <div className="w-48 h-6 rounded-md bg-muted/60" />
          <div className="w-72 h-4 rounded-md bg-muted/40" />
          <div className="w-36 h-10 rounded-xl bg-muted/50 mt-4" />
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="p-6 h-48 bg-card/30"><div /></GlassCard>
        <GlassCard className="p-6 h-48 bg-card/30 md:col-span-2"><div /></GlassCard>
      </div>

      <span className="sr-only">Loading image conversion workspace...</span>
    </div>
  );
}
