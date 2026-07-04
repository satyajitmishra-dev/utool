"use client";

import React, { useState, useEffect } from "react";
import { History, Trash2, X, ShieldCheck, Clock, ArrowRight, FileImage } from "lucide-react";
import { ImageHistoryRecord, getImageHistory, clearImageHistory, deleteImageHistoryRecord } from "@/lib/image/history";
import { formatByteSize } from "@/lib/image/compression";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface ImageHistoryProps {
  toolSlug?: string;
  onClose: () => void;
}

export function ImageHistory({ toolSlug, onClose }: ImageHistoryProps) {
  const [records, setRecords] = useState<ImageHistoryRecord[]>([]);

  useEffect(() => {
    setRecords(getImageHistory(toolSlug));
  }, [toolSlug]);

  const handleClearAll = () => {
    clearImageHistory(toolSlug);
    setRecords([]);
  };

  const handleDeleteItem = (id: string) => {
    deleteImageHistoryRecord(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <GlassCard className="relative w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden bg-card/95 border border-border/80 shadow-2xl rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 md:p-6 border-b border-border/60 bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 id="history-title" className="font-bold text-lg text-foreground">
                Conversion History
              </h2>
              <p className="text-xs text-muted-foreground">
                Recent image transformations completed in this browser
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {records.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearAll}
                className="text-xs font-semibold h-8 px-3 text-destructive hover:bg-destructive/10 hover:border-destructive/30"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                Clear All
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="rounded-full h-8 w-8 text-muted-foreground hover:text-foreground"
              aria-label="Close history modal"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* List Content */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-3">
          {records.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <FileImage className="w-12 h-12 text-muted-foreground/40 mx-auto" />
              <p className="text-sm font-semibold text-muted-foreground">No recent conversions found.</p>
              <p className="text-xs text-muted-foreground/80 max-w-sm mx-auto">
                Once you convert images, statistical logs appear here. Binary files are never stored.
              </p>
            </div>
          ) : (
            records.map((record) => {
              const reduction =
                record.originalSize > 0
                  ? Math.round(((record.originalSize - record.convertedSize) / record.originalSize) * 100)
                  : 0;

              return (
                <div
                  key={record.id}
                  className="p-3.5 rounded-2xl bg-muted/30 border border-border/50 flex items-center justify-between gap-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground truncate" title={record.originalName}>
                        {record.originalName}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold px-2 py-0">
                        {record.format.toUpperCase()}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{formatByteSize(record.originalSize)} → {formatByteSize(record.convertedSize)}</span>
                      <span>•</span>
                      <span className={reduction > 0 ? "text-emerald-600 dark:text-emerald-400 font-semibold" : ""}>
                        {reduction > 0 ? `-${reduction}% smaller` : `+${Math.abs(reduction)}%`}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(record.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteItem(record.id)}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive flex-shrink-0 rounded-xl"
                    aria-label="Delete history entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              );
            })
          )}
        </div>

        {/* Privacy Footer */}
        <div className="p-4 border-t border-border/60 bg-muted/40 flex items-center justify-center gap-2 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          <span>Privacy Guaranteed: Only metadata statistics are logged locally. Files are never stored or uploaded.</span>
        </div>
      </GlassCard>
    </div>
  );
}
