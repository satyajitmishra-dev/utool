// src/components/ui/skeleton.tsx

"use client";

import React from "react";
import { cn } from "@/utils/cn";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn("skeleton animate-shimmer", className)} />;
}

/* Pre-composed Skeletons Library */

// Text Block Skeletons
export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2.5 w-full">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn("h-4", i === lines - 1 ? "w-2/3" : "w-full")}
        />
      ))}
    </div>
  );
}

// Single Card Skeleton
export function SkeletonCard() {
  return (
    <div className="glass-card rounded-2xl p-6 space-y-4 border border-border/80 bg-card/30">
      <div className="flex justify-between items-center">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-5 w-12" />
      </div>
      <Skeleton className="h-12 w-12 rounded-2xl" />
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <div className="pt-4 border-t border-border/40 flex justify-between">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  );
}

// Grid Dashboard Skeletons
export function SkeletonDashboard({ limit = 6 }: { limit?: number }) {
  return (
    <div className="space-y-6 w-full">
      <div className="space-y-2 text-left">
        <Skeleton className="h-8 w-1/4 rounded-lg" />
        <Skeleton className="h-4 w-1/2 rounded-md" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: limit }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

// Data Tables Skeletons
export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="w-full border border-border/80 rounded-2xl overflow-hidden bg-card/30 backdrop-blur-md">
      {/* Table Header */}
      <div className="bg-muted/40 p-4 border-b border-border/60 flex items-center gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1" />
        ))}
      </div>
      {/* Table Rows */}
      <div className="divide-y divide-border/40">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="p-4 flex items-center gap-4">
            {Array.from({ length: cols }).map((_, cIdx) => (
              <Skeleton
                key={cIdx}
                className={cn("h-3.5 flex-1", cIdx === 0 ? "w-1/3" : "w-full")}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// Workspace Document/Code Editor Skeleton
export function SkeletonEditor() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full min-h-[450px]">
      {/* Left Sidebar Menu */}
      <div className="lg:col-span-3 space-y-3.5 border-r border-border/40 pr-4 hidden lg:block">
        <Skeleton className="h-8 w-3/4 rounded-lg" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-xl" />
        ))}
      </div>
      {/* Canvas Text Area */}
      <div className="lg:col-span-6 space-y-6">
        <div className="flex items-center justify-between border-b border-border/40 pb-3">
          <Skeleton className="h-6 w-1/3 rounded" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
        <Skeleton className="h-64 w-full rounded-2xl border border-border/80" />
      </div>
      {/* Right Properties Inspector */}
      <div className="lg:col-span-3 space-y-4 border-l border-border/40 pl-4 hidden lg:block">
        <Skeleton className="h-6 w-1/2 rounded" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    </div>
  );
}

// Drag & Drop File Uploader Skeleton
export function SkeletonUploader() {
  return (
    <div className="w-full border-2 border-dashed border-border rounded-3xl p-10 flex flex-col items-center justify-center gap-4 bg-card/20 backdrop-blur-xs">
      <Skeleton className="h-14 w-14 rounded-2xl" />
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-3.5 w-1/4" />
      <div className="flex gap-2.5 mt-4">
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-20 rounded-full" />
      </div>
    </div>
  );
}

// Media Image Preview Box Skeleton
export function SkeletonImagePreview() {
  return (
    <div className="glass-card rounded-2xl p-4 border border-border bg-card/30 flex flex-col gap-3 max-w-sm mx-auto">
      <Skeleton className="aspect-video w-full rounded-xl" />
      <div className="flex justify-between items-center">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3.5 w-16" />
      </div>
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

// PDF Document Multi-page Thumbnail Skeleton
export function SkeletonPdfViewer() {
  return (
    <div className="flex gap-4 w-full h-[400px]">
      {/* Thumbnail Sidebar */}
      <div className="w-20 border-r border-border/40 pr-2 flex flex-col gap-3 shrink-0 hidden sm:flex">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="w-full aspect-[3/4] rounded-md" />
        ))}
      </div>
      {/* Scrollable Center viewport */}
      <div className="flex-1 bg-muted/20 border border-border/60 rounded-2xl p-4 flex flex-col items-center overflow-y-auto">
        <Skeleton className="w-[85%] aspect-[3/4] rounded-lg shadow-sm mb-4" />
        <Skeleton className="w-[85%] aspect-[3/4] rounded-lg shadow-sm" />
      </div>
    </div>
  );
}

// Chat bubbles timeline
export function SkeletonAiChat({ limit = 4 }: { limit?: number }) {
  return (
    <div className="w-full space-y-4 p-4 border border-border/80 rounded-2xl bg-card/30">
      {Array.from({ length: limit }).map((_, i) => {
        const isAgent = i % 2 === 0;
        return (
          <div key={i} className={cn("flex gap-3", isAgent ? "justify-start" : "justify-end")}>
            {isAgent && <Skeleton className="h-8 w-8 rounded-full shrink-0" />}
            <div className="space-y-1.5 max-w-md w-full">
              <Skeleton className={cn("h-10 rounded-2xl", isAgent ? "bg-primary/5 rounded-tl-xs" : "bg-muted rounded-tr-xs")} />
            </div>
            {!isAgent && <Skeleton className="h-8 w-8 rounded-full shrink-0" />}
          </div>
        );
      })}
    </div>
  );
}

// Interactive charts layout
export function SkeletonCharts() {
  return (
    <div className="glass-card p-5 rounded-2xl border border-border bg-card/30 space-y-6 w-full text-left">
      <Skeleton className="h-5 w-1/4" />
      <div className="flex items-end justify-around h-44 gap-4 px-2">
        <Skeleton className="h-[20%] w-8 rounded-t" />
        <Skeleton className="h-[50%] w-8 rounded-t" />
        <Skeleton className="h-[80%] w-8 rounded-t" />
        <Skeleton className="h-[40%] w-8 rounded-t" />
        <Skeleton className="h-[90%] w-8 rounded-t" />
        <Skeleton className="h-[65%] w-8 rounded-t" />
      </div>
      <div className="flex justify-center gap-4 pt-2 border-t border-border/40">
        <Skeleton className="h-4 w-16 rounded-full" />
        <Skeleton className="h-4 w-20 rounded-full" />
      </div>
    </div>
  );
}

// Workspace Toolbar
export function SkeletonToolbar() {
  return (
    <div className="flex items-center gap-3 p-3 border border-border/60 rounded-2xl bg-card/40 w-full">
      <Skeleton className="h-8 w-8 rounded-lg" />
      <Skeleton className="h-8 w-24 rounded-lg" />
      <div className="h-6 w-[1px] bg-border/60 mx-1" />
      <Skeleton className="h-8 w-8 rounded-full" />
      <Skeleton className="h-8 w-8 rounded-full" />
      <Skeleton className="h-8 w-8 rounded-full" />
      <div className="flex-1" />
      <Skeleton className="h-8 w-20 rounded-full" />
    </div>
  );
}

// Sidebar list
export function SkeletonSidebar() {
  return (
    <div className="flex flex-col gap-3 w-full p-2">
      <Skeleton className="h-8 w-3/4 rounded-lg mb-2" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-1">
          <Skeleton className="h-4 w-4 rounded" />
          <Skeleton className="h-4 flex-1 rounded" />
        </div>
      ))}
    </div>
  );
}

// Timeline processing history
export function SkeletonHistory() {
  return (
    <div className="space-y-4 w-full p-4 border border-border/60 rounded-2xl bg-card/30">
      <Skeleton className="h-5 w-1/3 rounded mb-2" />
      <div className="relative border-l border-border/40 pl-6 space-y-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="relative">
            <div className="absolute -left-[30px] top-0.5 bg-background border border-border h-4.5 w-4.5 rounded-full flex items-center justify-center">
              <div className="h-2 w-2 bg-primary rounded-full animate-ping" />
            </div>
            <div className="space-y-1 text-left">
              <Skeleton className="h-4 w-1/3 rounded" />
              <Skeleton className="h-3 w-2/3 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Analytics metric blocks
export function SkeletonAnalytics() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="glass-card p-4 rounded-xl border border-border bg-card/25 text-left space-y-2">
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-1.5 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}

// Execution output results
export function SkeletonResults() {
  return (
    <div className="glass-card p-6 rounded-2xl border border-border bg-card/30 space-y-4 text-left w-full">
      <div className="flex justify-between items-center">
        <Skeleton className="h-5 w-1/4" />
        <Skeleton className="h-8 w-20 rounded-full" />
      </div>
      <Skeleton className="h-32 w-full rounded-xl" />
      <div className="flex gap-2 pt-2">
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>
    </div>
  );
}

// Tool wrapper loader
export function SkeletonTool({ type = "tool" }: { type?: string }) {
  if (type === "table") return <SkeletonTable />;
  if (type === "editor") return <SkeletonEditor />;
  if (type === "uploader") return <SkeletonUploader />;
  if (type === "chat") return <SkeletonAiChat />;
  if (type === "charts") return <SkeletonCharts />;
  if (type === "dashboard") return <SkeletonDashboard />;

  return (
    <div className="space-y-6 w-full animate-fade-in">
      <SkeletonToolbar />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-3">
          <SkeletonSidebar />
        </div>
        <div className="lg:col-span-6 space-y-4">
          <SkeletonUploader />
          <SkeletonResults />
        </div>
        <div className="lg:col-span-3">
          <SkeletonHistory />
        </div>
      </div>
    </div>
  );
}
