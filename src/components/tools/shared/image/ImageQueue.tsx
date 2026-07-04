"use client";

import React, { useState, useEffect } from "react";
import { Play, Pause, RefreshCw, Trash2, ShieldAlert, CheckCircle2, AlertCircle, Clock, Zap, Download } from "lucide-react";
import { BatchQueueItem, calculateQueueStats } from "@/lib/image/queue";
import { ImageResult } from "./ImageResult";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export interface ImageQueueProps {
  items: BatchQueueItem[];
  startTimeMs?: number;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onDownloadAll: () => void;
  onPreview: (item: BatchQueueItem) => void;
  onCompare: (item: BatchQueueItem) => void;
  onDownloadSingle: (item: BatchQueueItem) => void;
}

export function ImageQueue({
  items,
  startTimeMs,
  onRetry,
  onRemove,
  onClearAll,
  onDownloadAll,
  onPreview,
  onCompare,
  onDownloadSingle,
}: ImageQueueProps) {
  const [stats, setStats] = useState(() => calculateQueueStats(items, startTimeMs));

  useEffect(() => {
    const timer = setInterval(() => {
      setStats(calculateQueueStats(items, startTimeMs));
    }, 200);
    return () => clearInterval(timer);
  }, [items, startTimeMs]);

  if (items.length === 0) return null;

  const isProcessing = stats.processingCount > 0 || stats.waitingCount > 0;
  const hasCompleted = stats.completedCount > 0;
  const hasFailed = stats.failedCount > 0 || stats.unsupportedCount > 0;

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-300">
      {/* Master Batch Progress Card */}
      <GlassCard className="p-6 md:p-8 bg-card/80 backdrop-blur-xl border border-border/80 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/50">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h3 className="font-extrabold text-lg md:text-xl text-foreground flex items-center gap-2">
                Batch Conversion Queue
              </h3>
              <Badge variant="primary" className="bg-primary/10 text-primary font-mono font-bold px-2.5 py-0.5 text-xs">
                {stats.completedCount} / {stats.totalCount - stats.unsupportedCount} Done
              </Badge>
            </div>
            <p className="text-xs md:text-sm text-muted-foreground font-medium">
              {isProcessing
                ? "Processing images client-side in background workers..."
                : "All valid images have been processed."}
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center">
            {hasCompleted && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={onDownloadAll}
                className="gap-2 font-bold text-xs shadow-lg hover:shadow-xl transition-all h-10 px-4 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Download className="w-4 h-4" />
                Download All ZIP ({stats.completedCount})
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClearAll}
              disabled={isProcessing}
              className="gap-1.5 font-semibold text-xs h-10 px-3 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear All
            </Button>
          </div>
        </div>

        {/* Real-time Batch Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-foreground">
            <span className="flex items-center gap-2">
              {isProcessing ? (
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-primary animate-ping" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 inline" />
              )}
              {isProcessing ? `Processing (${stats.overallProgress}%)` : "Conversion Complete"}
            </span>
            <span className="font-mono text-primary">{stats.overallProgress}%</span>
          </div>
          <Progress value={stats.overallProgress} className="h-3 rounded-full bg-muted/80 overflow-hidden" />
        </div>

        {/* Real-time Analytics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 rounded-2xl bg-muted/40 border border-border/40 flex flex-col gap-1">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary" />
              Est. Time Remaining
            </span>
            <span className="text-sm font-extrabold text-foreground font-mono">
              {isProcessing && stats.etaSeconds > 0 ? `${stats.etaSeconds} sec` : "0 sec"}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-muted/40 border border-border/40 flex flex-col gap-1">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              Processing Speed
            </span>
            <span className="text-sm font-extrabold text-foreground font-mono">
              {isProcessing && stats.speedMbPerSec > 0 ? `${stats.speedMbPerSec} MB/s` : "Idle"}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col gap-1">
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              Completed Successfully
            </span>
            <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 font-mono">
              {stats.completedCount} items
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-destructive/10 border border-destructive/20 flex flex-col gap-1">
            <span className="text-[11px] font-medium text-destructive">
              Failed / Unsupported
            </span>
            <span className="text-sm font-extrabold text-destructive font-mono">
              {stats.failedCount + stats.unsupportedCount} items
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Individual Items List */}
      <div className="space-y-4">
        {items.map((item) => {
          // Completed items use dedicated ImageResult component
          if (item.status === "completed") {
            return (
              <ImageResult
                key={item.id}
                item={item}
                onDownload={onDownloadSingle}
                onDelete={onRemove}
                onCompare={onCompare}
                onPreview={onPreview}
              />
            );
          }

          // Unsupported/Skipped item report card
          if (item.isUnsupported) {
            return (
              <GlassCard key={item.id} className="p-4 bg-amber-500/5 border border-amber-500/30 rounded-2xl">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-foreground">{item.name}</h4>
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                        {item.unsupportedReason || "Skipped: Unsupported input format for this tool."}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onRemove(item.id)}
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    aria-label="Remove skipped item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </GlassCard>
            );
          }

          // Failed conversion error card with Retry button
          if (item.status === "failed") {
            return (
              <GlassCard key={item.id} className="p-4 bg-destructive/5 border border-destructive/30 rounded-2xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-destructive/10 text-destructive">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-foreground">{item.name}</h4>
                      <p className="text-xs text-destructive font-medium">
                        {item.error || "Conversion failed. Please verify the file is intact."}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onRetry(item.id)}
                      className="gap-1.5 text-xs font-semibold h-8 px-3 hover:bg-background"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemove(item.id)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      aria-label="Remove failed item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </GlassCard>
            );
          }

          // Waiting or Processing state card
          return (
            <GlassCard key={item.id} className="p-4 bg-card/40 border border-border/50 rounded-2xl">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-muted/60 flex items-center justify-center flex-shrink-0 border border-border/40">
                    {item.status === "processing" ? (
                      <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                    ) : (
                      <Clock className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-foreground truncate">{item.name}</h4>
                      <span className="text-xs font-mono font-bold text-primary">
                        {item.status === "processing" ? `${item.progress}%` : "Waiting..."}
                      </span>
                    </div>
                    {item.status === "processing" ? (
                      <Progress value={item.progress} className="h-1.5 rounded-full" />
                    ) : (
                      <div className="h-1.5 w-full bg-muted/60 rounded-full" />
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(item.id)}
                  className="h-8 w-8 text-muted-foreground hover:text-foreground flex-shrink-0"
                  title="Cancel item"
                  aria-label="Cancel queue item"
                >
                  ✕
                </Button>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
