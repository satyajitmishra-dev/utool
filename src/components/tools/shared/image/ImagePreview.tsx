"use client";

import React, { useState } from "react";
import { ZoomIn, ZoomOut, RotateCw, RotateCcw, RefreshCw, X, Maximize2, Info, CheckCircle2, AlertCircle } from "lucide-react";
import { BatchQueueItem } from "@/lib/image/queue";
import { PreviewTransform, DEFAULT_TRANSFORM, zoomIn, zoomOut, resetTransform, rotateClockwise, rotateCounterClockwise } from "@/lib/image/preview";
import { formatByteSize, calculateCompressionPercentage } from "@/lib/image/compression";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface ImagePreviewProps {
  item: BatchQueueItem;
  onClose: () => void;
}

export function ImagePreview({ item, onClose }: ImagePreviewProps) {
  const [transform, setTransform] = useState<PreviewTransform>(DEFAULT_TRANSFORM);
  const [showConverted, setShowConverted] = useState<boolean>(!!item.convertedUrl);

  const activeUrl = showConverted && item.convertedUrl ? item.convertedUrl : item.previewUrl;
  const activeLabel = showConverted && item.convertedUrl ? "Converted Output" : "Original Source";

  const reduction = item.convertedSize ? calculateCompressionPercentage(item.originalSize, item.convertedSize) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <GlassCard className="relative w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden bg-card/95 border border-border/80 shadow-2xl rounded-3xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-border/60 bg-muted/30">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="p-2 rounded-xl bg-primary/10 text-primary flex-shrink-0">
              <Maximize2 className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <h2 id="preview-title" className="font-bold text-base md:text-lg text-foreground truncate">
                {item.name}
              </h2>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{item.width && item.height ? `${item.width} × ${item.height} px` : "Dimensions Auto"}</span>
                <span>•</span>
                <span>{formatByteSize(showConverted && item.convertedSize ? item.convertedSize : item.originalSize)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {item.convertedUrl && (
              <div className="flex items-center bg-muted/60 p-1 rounded-xl border border-border/50">
                <Button
                  type="button"
                  variant={!showConverted ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => setShowConverted(false)}
                  className="text-xs h-7 px-3 font-semibold rounded-lg"
                >
                  Original
                </Button>
                <Button
                  type="button"
                  variant={showConverted ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => setShowConverted(true)}
                  className="text-xs h-7 px-3 font-semibold rounded-lg"
                >
                  Converted
                </Button>
              </div>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="rounded-full h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-muted"
              aria-label="Close preview modal"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Interactive Canvas Area */}
        <div className="relative flex-1 overflow-hidden bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#374151_1px,transparent_1px)] [background-size:16px_16px] bg-muted/20 flex items-center justify-center p-6 min-h-[300px]">
          {/* Checkerboard pattern for transparency */}
          <div
            className="relative flex items-center justify-center transition-all duration-300 max-w-full max-h-full overflow-auto shadow-2xl rounded-xl border border-border/40"
            style={{
              transform: `scale(${transform.scale}) rotate(${transform.rotation}deg)`,
              transformOrigin: "center center",
              backgroundImage: "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)",
              backgroundSize: "20px 20px",
              backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
              backgroundColor: "#fff",
            }}
          >
            <img
              src={activeUrl}
              alt={item.name}
              className="max-w-full max-h-[60vh] object-contain block pointer-events-none select-none"
            />
          </div>

          {/* Floating Transform Toolbar */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1.5 p-1.5 rounded-2xl bg-card/90 backdrop-blur-xl border border-border/80 shadow-xl">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTransform((curr) => zoomOut(curr))}
              disabled={transform.scale <= 0.25}
              className="h-8 w-8 rounded-xl hover:bg-muted"
              title="Zoom Out"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <span className="text-xs font-mono font-bold w-12 text-center text-foreground">
              {Math.round(transform.scale * 100)}%
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTransform((curr) => zoomIn(curr))}
              disabled={transform.scale >= 4.0}
              className="h-8 w-8 rounded-xl hover:bg-muted"
              title="Zoom In"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </Button>

            <div className="w-px h-5 bg-border/60 mx-1" />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTransform((curr) => rotateCounterClockwise(curr))}
              className="h-8 w-8 rounded-xl hover:bg-muted"
              title="Rotate Counter-Clockwise"
              aria-label="Rotate counter-clockwise"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTransform((curr) => rotateClockwise(curr))}
              className="h-8 w-8 rounded-xl hover:bg-muted"
              title="Rotate Clockwise"
              aria-label="Rotate clockwise"
            >
              <RotateCw className="w-4 h-4" />
            </Button>

            <div className="w-px h-5 bg-border/60 mx-1" />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTransform(resetTransform())}
              className="h-8 w-8 rounded-xl hover:bg-muted"
              title="Reset Transform"
              aria-label="Reset transform"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Footer Info Strip */}
        <div className="p-4 md:p-5 border-t border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="bg-background font-semibold px-3 py-1">
              Active View: {activeLabel}
            </Badge>
            {item.processingTimeMs && (
              <span className="text-muted-foreground">
                Processing Time: <strong className="text-foreground">{item.processingTimeMs} ms</strong>
              </span>
            )}
          </div>

          {item.convertedSize && (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Compression Difference:</span>
              <Badge
                variant={reduction >= 0 ? "default" : "error"}
                className={`font-bold px-2.5 py-0.5 ${
                  reduction >= 0 ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" : ""
                }`}
              >
                {reduction >= 0 ? `-${reduction}% smaller` : `+${Math.abs(reduction)}% larger`}
              </Badge>
            </div>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
