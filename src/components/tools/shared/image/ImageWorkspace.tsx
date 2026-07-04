"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { ImageConverterConfig } from "@/lib/image/registry";
import { convertImage, ImageConversionOptions } from "@/lib/image/converter";
import { BatchQueueItem } from "@/lib/image/queue";
import { addImageHistoryRecord } from "@/lib/image/history";
import { downloadBlob, downloadBatchZip, downloadComparisonImage } from "@/lib/image/download";
import { ImageUploader } from "./ImageUploader";
import { ImageSettings } from "./ImageSettings";
import { ImageQueue } from "./ImageQueue";
import { ImageError } from "./ImageError";
import { ImagePreview } from "./ImagePreview";
import { ImageToolbar } from "./ImageToolbar";
import { ImageHistory } from "./ImageHistory";
import { GlassCard } from "@/components/ui/glass-card";
import { ShieldCheck, Cpu, Layers } from "lucide-react";

export interface ImageWorkspaceProps {
  config: ImageConverterConfig;
}

export function ImageWorkspace({ config }: ImageWorkspaceProps) {
  const [queue, setQueue] = useState<BatchQueueItem[]>([]);
  const [options, setOptions] = useState<ImageConversionOptions>({});
  const [error, setError] = useState<{
    title: string;
    message: string;
    recoveryAdvice?: string;
    expectedFormat?: string;
    receivedFormat?: string;
  } | null>(null);

  const [previewItem, setPreviewItem] = useState<BatchQueueItem | null>(null);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [startTimeMs, setStartTimeMs] = useState<number | undefined>(undefined);

  const processingRef = useRef<boolean>(false);
  const optionsRef = useRef<ImageConversionOptions>(options);

  // Keep ref in sync with state
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  // Initialize options with defaults from config
  useEffect(() => {
    if (config.settingsSchema) {
      setOptions({
        quality: config.settingsSchema.defaultQuality || 0.85,
        backgroundColor: config.settingsSchema.defaultBgColor || (config.outputFormat === "jpg" ? "#FFFFFF" : "transparent"),
        resolutionScale: config.settingsSchema.defaultScale || 1,
        removeMetadata: true,
      });
    }
  }, [config]);

  // Clean up object URLs when component unmounts
  useEffect(() => {
    return () => {
      queue.forEach((item) => {
        if (item.previewUrl && item.previewUrl.startsWith("blob:")) URL.revokeObjectURL(item.previewUrl);
        if (item.convertedUrl && item.convertedUrl.startsWith("blob:")) URL.revokeObjectURL(item.convertedUrl);
      });
    };
  }, []);

  const runQueueProcessing = useCallback(
    async (itemsToProcess: BatchQueueItem[]) => {
      if (processingRef.current || itemsToProcess.length === 0) return;
      processingRef.current = true;
      setIsProcessing(true);
      if (!startTimeMs) setStartTimeMs(performance.now());

      for (const item of itemsToProcess) {
        if (item.status !== "waiting" && item.status !== "failed") continue;

        // Mark processing
        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: "processing", progress: 20 } : q))
        );

        try {
          const result = await convertImage(item.file, config, optionsRef.current);

          const convertedUrl = URL.createObjectURL(result.blob);
          const origExt = item.file.name.split('.').pop() || "img";
          const baseName = item.file.name.substring(0, item.file.name.lastIndexOf('.')) || item.file.name;
          const convertedName = `${baseName}.${config.outputFormat.toLowerCase()}`;

          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "completed",
                    progress: 100,
                    convertedBlob: result.blob,
                    convertedUrl,
                    convertedSize: result.convertedSize,
                    format: result.format,
                    width: result.width,
                    height: result.height,
                    processingTimeMs: result.processingTimeMs,
                  }
                : q
            )
          );

          // Record privacy-safe metadata history
          addImageHistoryRecord({
            toolSlug: config.slug,
            toolTitle: config.title,
            originalName: item.file.name,
            convertedName,
            originalSize: item.originalSize,
            convertedSize: result.convertedSize,
            format: result.format,
            processingTimeMs: result.processingTimeMs,
          });
        } catch (err: any) {
          console.error("Conversion failed for item:", item.name, err);
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "failed",
                    progress: 100,
                    error: err.message || "Failed to convert image.",
                  }
                : q
            )
          );
        }
      }

      processingRef.current = false;
      setIsProcessing(false);
      setStartTimeMs(undefined);
    },
    [config, startTimeMs]
  );

  const handleFilesSelected = useCallback(
    (files: File[]) => {
      setError(null);
      const newItems: BatchQueueItem[] = files.map((file) => ({
        id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        file,
        name: file.name,
        status: "waiting",
        progress: 0,
        originalSize: file.size,
        previewUrl: URL.createObjectURL(file),
      }));

      setQueue((prev) => {
        const combined = [...prev, ...newItems];
        // Trigger queue processing automatically
        setTimeout(() => runQueueProcessing(combined), 50);
        return combined;
      });
    },
    [runQueueProcessing]
  );

  const handleRetryItem = (id: string) => {
    setQueue((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status: "waiting", progress: 0, error: undefined } : q))
    );
    setTimeout(() => {
      setQueue((curr) => {
        runQueueProcessing(curr);
        return curr;
      });
    }, 50);
  };

  const handleRemoveItem = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((q) => q.id === id);
      if (target) {
        if (target.previewUrl) URL.revokeObjectURL(target.previewUrl);
        if (target.convertedUrl) URL.revokeObjectURL(target.convertedUrl);
      }
      return prev.filter((q) => q.id !== id);
    });
  };

  const handleClearAll = () => {
    queue.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      if (item.convertedUrl) URL.revokeObjectURL(item.convertedUrl);
    });
    setQueue([]);
    setError(null);
  };

  const handleDownloadSingle = (item: BatchQueueItem) => {
    if (!item.convertedBlob) return;
    const baseName = item.file.name.substring(0, item.file.name.lastIndexOf('.')) || item.file.name;
    const filename = `${baseName}.${config.outputFormat.toLowerCase()}`;
    downloadBlob(item.convertedBlob, filename);
  };

  const handleDownloadAllZip = () => {
    const completed = queue.filter((item) => item.status === "completed" && item.convertedBlob);
    if (completed.length === 0) return;

    const files = completed.map((item) => {
      const baseName = item.file.name.substring(0, item.file.name.lastIndexOf('.')) || item.file.name;
      return {
        blob: item.convertedBlob!,
        filename: `${baseName}.${config.outputFormat.toLowerCase()}`,
      };
    });

    downloadBatchZip(files, `utool-${config.slug}-converted.zip`);
  };

  const handleCompareItem = (item: BatchQueueItem) => {
    if (!item.convertedBlob) return;
    const baseName = item.file.name.substring(0, item.file.name.lastIndexOf('.')) || item.file.name;
    downloadComparisonImage(item.file, item.convertedBlob, `${baseName}-comparison.png`);
  };

  // Re-run conversion on completed items if settings change dynamically!
  const handleSettingsChange = (newOpts: ImageConversionOptions) => {
    setOptions(newOpts);
    if (queue.length > 0) {
      setQueue((prev) =>
        prev.map((q) =>
          q.status === "completed" || q.status === "failed" ? { ...q, status: "waiting", progress: 0 } : q
        )
      );
      setTimeout(() => {
        setQueue((curr) => {
          runQueueProcessing(curr);
          return curr;
        });
      }, 50);
    }
  };

  const completedCount = queue.filter((q) => q.status === "completed").length;

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8 pb-16 px-2 sm:px-4">
      {/* Dynamic Error Report Banner */}
      {error && (
        <ImageError
          title={error.title}
          message={error.message}
          recoveryAdvice={error.recoveryAdvice}
          expectedFormat={error.expectedFormat}
          receivedFormat={error.receivedFormat}
          onDismiss={() => setError(null)}
          onRetry={() => {
            setError(null);
            // Re-trigger picker if retry clicked
          }}
        />
      )}

      {/* Main Responsive Grid Layout (Ensuring no Ad Overlap) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative">
        {/* Left Primary Work Area (8 Cols on Desktop) */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          <ImageUploader
            config={config}
            onFilesSelected={handleFilesSelected}
            onError={(err) => setError(err)}
            disabled={isProcessing}
            compact={queue.length > 0}
          />

          <ImageQueue
            items={queue}
            startTimeMs={startTimeMs}
            onRetry={handleRetryItem}
            onRemove={handleRemoveItem}
            onClearAll={handleClearAll}
            onDownloadAll={handleDownloadAllZip}
            onPreview={(item) => setPreviewItem(item)}
            onCompare={handleCompareItem}
            onDownloadSingle={handleDownloadSingle}
          />
        </div>

        {/* Right Settings & Privacy Column (4 Cols on Desktop) */}
        <div className="lg:col-span-4 space-y-6 sticky top-6">
          <ImageSettings
            config={config}
            options={options}
            onChange={handleSettingsChange}
            disabled={isProcessing || queue.length === 0}
          />

          {/* Offline-First Security Info Card */}
          <GlassCard className="p-6 bg-card/30 border border-border/50 rounded-3xl space-y-3">
            <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              <ShieldCheck className="w-5 h-5 flex-shrink-0" />
              <span>Enterprise-Grade Privacy</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your images never leave your computer. UTool processes files entirely in your browser using advanced OffscreenCanvas Web Workers. No server storage, no logging, zero data leaks.
            </p>
          </GlassCard>
        </div>
      </div>

      {/* Sticky Bottom Action Toolbar */}
      <ImageToolbar
        completedCount={completedCount}
        totalCount={queue.length}
        isProcessing={isProcessing}
        onAddMore={() => {
          const input = document.querySelector('input[type="file"]') as HTMLInputElement;
          if (input) input.click();
        }}
        onDownloadAll={handleDownloadAllZip}
        onClearAll={handleClearAll}
        onToggleHistory={() => setShowHistory(true)}
        historyCount={0}
      />

      {/* Preview Modal */}
      {previewItem && (
        <ImagePreview item={previewItem} onClose={() => setPreviewItem(null)} />
      )}

      {/* History Modal */}
      {showHistory && (
        <ImageHistory toolSlug={config.slug} onClose={() => setShowHistory(false)} />
      )}
    </div>
  );
}
