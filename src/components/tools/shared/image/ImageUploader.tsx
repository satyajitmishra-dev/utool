"use client";

import React, { useState, useRef, useCallback } from "react";
import { Upload, FileImage, ShieldCheck, Cpu, AlertCircle, Sparkles, CheckCircle2 } from "lucide-react";
import { ImageConverterConfig } from "@/lib/image/registry";
import { validateImageFile } from "@/lib/image/validator";
import { GlassCard } from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";

export interface ImageUploaderProps {
  config: ImageConverterConfig;
  onFilesSelected: (validFiles: File[]) => void;
  onError: (error: {
    title: string;
    message: string;
    recoveryAdvice?: string;
    expectedFormat?: string;
    receivedFormat?: string;
  }) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function ImageUploader({ config, onFilesSelected, onError, disabled = false, compact = false }: ImageUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const friendlyInputs = config.inputFormats.map((f) => f.toUpperCase()).join('/');
  const outputFmt = config.outputFormat.toUpperCase();
  const maxSizeMb = Math.round((config.maxSizeBytes || 100 * 1024 * 1024) / (1024 * 1024));

  const processIncomingFiles = useCallback(
    async (fileList: File[]) => {
      if (disabled || fileList.length === 0) return;

      setIsValidating(true);
      const validFiles: File[] = [];

      for (const file of fileList) {
        const result = await validateImageFile(file, config);
        if (result.valid) {
          validFiles.push(file);
        } else {
          // Immediately trigger accessible error report for rejected files
          let title = "Validation Error";
          if (result.errorCode === 'WRONG_FORMAT') title = "Unsupported File Format";
          if (result.errorCode === 'IDENTICAL_FORMAT') title = "Identical Format";
          if (result.errorCode === 'OVERSIZED') title = "File Too Large";
          if (result.errorCode === 'CORRUPTED') title = "Corrupted Image";
          if (result.errorCode === 'EMPTY_FILE') title = "Empty File";

          onError({
            title,
            message: result.errorMessage || "This file cannot be processed.",
            recoveryAdvice: result.recoveryAdvice,
            expectedFormat: friendlyInputs,
            receivedFormat: result.detectedFormat,
          });
        }
      }

      setIsValidating(false);
      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
      }
    },
    [config, disabled, friendlyInputs, onError, onFilesSelected]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (disabled || !e.dataTransfer.files) return;
    const droppedFiles = Array.from(e.dataTransfer.files);
    await processIncomingFiles(droppedFiles);
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selectedFiles = Array.from(e.target.files);
    await processIncomingFiles(selectedFiles);
    // Reset file input so re-selecting same file triggers change
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const triggerPicker = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === "Enter" || e.key === " ") && !disabled) {
      e.preventDefault();
      triggerPicker();
    }
  };

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept={config.accept}
        multiple
        onChange={handleFileInputChange}
        className="hidden"
        disabled={disabled || isValidating}
        aria-label={`Upload ${friendlyInputs} images`}
      />

      {compact ? (
        <GlassCard
          role="button"
          tabIndex={disabled ? -1 : 0}
          onKeyDown={handleKeyDown}
          onClick={triggerPicker}
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          aria-disabled={disabled}
          className={`cursor-pointer rounded-2xl border-2 transition-all duration-200 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 group focus:outline-none focus:ring-2 focus:ring-primary/40 ${
            isDragOver
              ? "border-primary bg-primary/10 shadow-lg scale-[1.01]"
              : "border-dashed border-border/80 hover:border-primary/60 bg-card/40 hover:bg-card/60 backdrop-blur-xl"
          } ${disabled ? "opacity-60 cursor-not-allowed pointer-events-none" : ""}`}
        >
          <div className="flex items-center gap-3.5 w-full sm:w-auto">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-transform flex-shrink-0 ${
                isDragOver
                  ? "bg-primary text-primary-foreground scale-110"
                  : "bg-primary/10 text-primary group-hover:scale-105 border border-primary/20"
              }`}
            >
              {isValidating ? (
                <Sparkles className="w-5 h-5 animate-spin text-primary" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>
            <div className="text-left min-w-0">
              <h4 className="text-sm font-extrabold text-foreground truncate">
                {isDragOver ? `Drop ${friendlyInputs} images now!` : "Add more images to queue"}
              </h4>
              <p className="text-xs text-muted-foreground truncate font-medium">
                Click or drag & drop ({friendlyInputs} → {outputFmt})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 self-end sm:self-center flex-shrink-0">
            <Badge variant="outline" className="text-[10px] px-2 py-0.5 bg-background/50 font-medium">
              Max {maxSizeMb} MB
            </Badge>
            <span className="text-xs font-bold text-primary underline decoration-primary/30 group-hover:decoration-primary transition-all">
              Browse Files
            </span>
          </div>
        </GlassCard>
      ) : (
        <GlassCard
          role="button"
          tabIndex={disabled ? -1 : 0}
          onKeyDown={handleKeyDown}
          onClick={triggerPicker}
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          aria-disabled={disabled}
          className={`relative overflow-hidden cursor-pointer rounded-3xl border-2 transition-all duration-300 p-8 md:p-12 text-center group focus:outline-none focus:ring-4 focus:ring-primary/40 ${
            isDragOver
              ? "border-primary bg-primary/10 shadow-2xl scale-[1.01]"
              : "border-dashed border-border/80 hover:border-primary/60 bg-card/40 hover:bg-card/60 backdrop-blur-xl"
          } ${disabled ? "opacity-60 cursor-not-allowed pointer-events-none" : ""}`}
        >
          {/* Glow Background Effect */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none transition-all group-hover:bg-primary/20" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none transition-all group-hover:bg-blue-500/20" />

          <div className="relative z-10 flex flex-col items-center justify-center max-w-xl mx-auto space-y-6">
            {/* Animated Icon Container */}
            <div
              className={`w-20 h-20 md:w-24 md:h-24 rounded-3xl flex items-center justify-center transition-transform duration-500 shadow-xl ${
                isDragOver
                  ? "bg-primary text-primary-foreground scale-110 rotate-3 shadow-primary/30"
                  : "bg-gradient-to-tr from-primary/20 via-primary/10 to-background text-primary group-hover:scale-105 border border-primary/20"
              }`}
            >
              {isValidating ? (
                <Sparkles className="w-10 h-10 md:w-12 md:h-12 animate-spin text-primary" />
              ) : (
                <Upload className="w-10 h-10 md:w-12 md:h-12 transition-transform group-hover:-translate-y-1" />
              )}
            </div>

            {/* Dynamic Prompt Header */}
            <div className="space-y-2">
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                {isDragOver ? `Drop ${friendlyInputs} images now!` : `Drop ${friendlyInputs} images here`}
              </h2>
              <p className="text-sm md:text-base text-muted-foreground font-medium">
                or click anywhere to browse from your device
              </p>
            </div>

            {/* Dynamic Capabilities Badges */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Badge variant="default" className="bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-xs font-semibold">
                <FileImage className="w-3.5 h-3.5 mr-1.5" />
                Supported: {friendlyInputs}
              </Badge>

              <Badge variant="default" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-3 py-1 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                Output: {outputFmt}
              </Badge>

              <Badge variant="outline" className="bg-background/60 text-muted-foreground border-border px-3 py-1 text-xs font-medium">
                Max Size: {maxSizeMb} MB
              </Badge>
            </div>

            {/* 100% Local Privacy Guarantee Footer */}
            <div className="pt-4 border-t border-border/50 w-full flex items-center justify-center gap-2 text-xs md:text-sm font-medium text-muted-foreground">
              <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
              <span>100% Local Processing • No Upload Required • Zero Server Logging</span>
            </div>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
