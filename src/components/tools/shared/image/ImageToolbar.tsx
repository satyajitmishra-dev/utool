"use client";

import React from "react";
import { Plus, Download, Trash2, History, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";

export interface ImageToolbarProps {
  completedCount: number;
  totalCount: number;
  isProcessing: boolean;
  onAddMore: () => void;
  onDownloadAll: () => void;
  onClearAll: () => void;
  onToggleHistory: () => void;
  historyCount: number;
}

export function ImageToolbar({
  completedCount,
  totalCount,
  isProcessing,
  onAddMore,
  onDownloadAll,
  onClearAll,
  onToggleHistory,
  historyCount,
}: ImageToolbarProps) {
  if (totalCount === 0 && historyCount === 0) return null;

  return (
    <div className="sticky bottom-4 z-40 w-full animate-in slide-in-from-bottom-4 duration-300">
      <GlassCard className="mx-auto max-w-3xl p-3 md:p-4 bg-card/90 backdrop-blur-2xl border border-border/80 shadow-2xl rounded-2xl flex flex-wrap items-center justify-between gap-3">
        {/* Left Status & Add More */}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddMore}
            disabled={isProcessing}
            className="gap-2 font-bold text-xs h-9 px-3 bg-background/80 hover:bg-background"
          >
            <Plus className="w-4 h-4 text-primary" />
            Add Images
          </Button>

          {historyCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onToggleHistory}
              className="gap-1.5 text-xs font-semibold h-9 px-3 text-muted-foreground hover:text-foreground"
            >
              <History className="w-4 h-4" />
              History ({historyCount})
            </Button>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {completedCount > 0 && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onDownloadAll}
              className="gap-2 font-bold text-xs h-9 px-4 bg-primary hover:bg-primary/90 text-primary-foreground shadow-md"
            >
              <Download className="w-4 h-4" />
              ZIP All ({completedCount})
            </Button>
          )}

          {totalCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearAll}
              disabled={isProcessing}
              className="gap-1 text-xs font-semibold h-9 px-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </Button>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
