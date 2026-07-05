// src/components/developer/Skeleton.tsx

import React from "react";

export function DeveloperSkeleton() {
  return (
    <div className="w-full space-y-6 animate-pulse select-none">
      {/* Toolbar Skeleton */}
      <div className="h-14 bg-muted/40 border border-border/50 rounded-2xl w-full" />

      {/* Grid panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-[350px] bg-muted/30 border border-border/50 rounded-2xl w-full" />
        <div className="h-[350px] bg-muted/30 border border-border/50 rounded-2xl w-full" />
      </div>

      {/* Stats Skeleton */}
      <div className="h-20 bg-muted/40 border border-border/50 rounded-2xl w-full" />
    </div>
  );
}
