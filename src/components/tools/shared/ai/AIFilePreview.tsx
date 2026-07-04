"use client";

import React from "react";
import { FileText, FileAudio, ImageIcon, X, Trash2 } from "lucide-react";

interface AIFilePreviewProps {
  fileName: string;
  fileSize: number;
  fileType: string;
  pages?: number;
  duration?: number;
  onClear: () => void;
}

export function AIFilePreview({
  fileName,
  fileSize,
  fileType,
  pages,
  duration,
  onClear
}: AIFilePreviewProps) {
  const isPdf = fileType === "application/pdf" || fileName.endsWith(".pdf");
  const isAudio = fileType.startsWith("audio/");
  const isImage = fileType.startsWith("image/");

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const formatDuration = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = Math.round(seconds % 60);
    return `${min}:${sec.toString().padStart(2, "0")}m`;
  };

  let icon = <FileText className="h-8 w-8 text-primary" />;
  if (isAudio) icon = <FileAudio className="h-8 w-8 text-success" />;
  if (isImage) icon = <ImageIcon className="h-8 w-8 text-accent" />;

  return (
    <div className="flex items-center justify-between p-3.5 border border-border bg-muted/30 rounded-xl">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-card border border-border rounded-lg shadow-xs">
          {icon}
        </div>
        <div className="space-y-0.5">
          <div className="text-sm font-semibold text-foreground max-w-[180px] md:max-w-[280px] truncate">
            {fileName}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{formatSize(fileSize)}</span>
            {pages && (
              <>
                <span>•</span>
                <span>{pages} pages</span>
              </>
            )}
            {duration && (
              <>
                <span>•</span>
                <span>{formatDuration(duration)}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onClear}
        className="p-1.5 hover:bg-muted text-muted-foreground hover:text-error rounded-lg transition-colors duration-150"
      >
        <X className="h-4.5 w-4.5" />
      </button>
    </div>
  );
}
