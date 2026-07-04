"use client";

import React from "react";
import { Download, Trash2, Eye, SplitSquareHorizontal, CheckCircle2, Clock, ArrowRight } from "lucide-react";
import { BatchQueueItem } from "@/lib/image/queue";
import { formatByteSize, calculateCompressionPercentage } from "@/lib/image/compression";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface ImageResultProps {
  item: BatchQueueItem;
  onDownload: (item: BatchQueueItem) => void;
  onDelete: (id: string) => void;
  onCompare: (item: BatchQueueItem) => void;
  onPreview: (item: BatchQueueItem) => void;
}

export function ImageResult({ item, onDownload, onDelete, onCompare, onPreview }: ImageResultProps) {
  if (item.status !== "completed" || !item.convertedBlob || !item.convertedUrl) {
    return null;
  }

  const origExtension = item.file.name.split('.').pop()?.toUpperCase() || "IMG";
  const convExtension = item.format || "IMG";
  const reduction = calculateCompressionPercentage(item.originalSize, item.convertedSize || 0);

  return (
    <GlassCard className="p-4 md:p-5 transition-all duration-300 hover:shadow-xl hover:border-primary/40 bg-card/60 backdrop-blur-xl group">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Thumbnail and Basic Info */}
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <div
            onClick={() => onPreview(item)}
            className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-muted/60 border border-border/60 flex-shrink-0 cursor-pointer group-hover:scale-[1.02] transition-transform flex items-center justify-center shadow-inner"
            title="Click to preview zoomed image"
          >
            <img
              src={item.convertedUrl}
              alt={item.name}
              className="w-full h-full object-cover block"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
              <Eye className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h4
                onClick={() => onPreview(item)}
                className="font-bold text-sm md:text-base text-foreground truncate cursor-pointer hover:text-primary transition-colors"
                title={item.name}
              >
                {item.name}
              </h4>
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-bold px-2 py-0.5">
                <CheckCircle2 className="w-3 h-3 mr-1 inline" />
                Done
              </Badge>
            </div>

            {/* Format Conversion & Dimensions Badge */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-medium">
              <span className="font-semibold text-foreground bg-muted/80 px-2 py-0.5 rounded-md border border-border/40">
                {origExtension}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-primary" />
              <span className="font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
                {convExtension}
              </span>
              {item.width && item.height && (
                <>
                  <span>•</span>
                  <span>{item.width} × {item.height} px</span>
                </>
              )}
            </div>

            {/* Sizes and Compression Ratio */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs pt-0.5">
              <span className="line-through text-muted-foreground/80">
                {formatByteSize(item.originalSize)}
              </span>
              <span className="font-extrabold text-foreground">
                {formatByteSize(item.convertedSize || 0)}
              </span>
              <Badge
                variant={reduction >= 0 ? "default" : "error"}
                className={`text-[11px] font-bold px-2 py-0.5 ${
                  reduction >= 0
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : ""
                }`}
              >
                {reduction >= 0 ? `-${reduction}%` : `+${Math.abs(reduction)}%`}
              </Badge>
              {item.processingTimeMs && (
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {item.processingTimeMs} ms
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 self-end sm:self-center w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-border/50">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onCompare(item)}
            className="gap-1.5 text-xs font-semibold h-9 px-3 hover:bg-muted"
            title="Side-by-side compare with original"
          >
            <SplitSquareHorizontal className="w-4 h-4 text-primary" />
            <span className="hidden md:inline">Compare</span>
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => onDownload(item)}
            className="gap-1.5 text-xs font-semibold h-9 px-4 shadow-md hover:shadow-lg transition-shadow"
            title="Download converted image"
          >
            <Download className="w-4 h-4" />
            Download
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onDelete(item.id)}
            className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
            title="Remove from list"
            aria-label="Delete result"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </GlassCard>
  );
}
