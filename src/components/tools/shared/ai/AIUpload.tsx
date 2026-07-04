"use client";

import React, { useRef, useState, useEffect } from "react";
import { Upload, X, File, Camera, FileAudio, FileText, Image as ImageIcon, RefreshCw } from "lucide-react";
import { fileValidators } from "@/lib/ai/validators";

interface AIUploadProps {
  supportedTypes?: string[]; // e.g. ["pdf", "image", "audio"]
  onFileSelect: (file: File) => void;
  onClear: () => void;
  selectedFile: File | null;
  progress?: number;
  loading?: boolean;
}

export function AIUpload({
  supportedTypes = [],
  onFileSelect,
  onClear,
  selectedFile,
  progress = 0,
  loading = false
}: AIUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const acceptsPdf = supportedTypes.includes("pdf");
  const acceptsImage = supportedTypes.includes("image");
  const acceptsAudio = supportedTypes.includes("audio");

  // Accept attribute helpers
  const getAcceptString = () => {
    const arr: string[] = [];
    if (acceptsPdf) arr.push(".pdf", "application/pdf");
    if (acceptsImage) arr.push("image/*");
    if (acceptsAudio) arr.push("audio/*");
    return arr.join(",");
  };

  // 1. Paste clipboard images/screenshots
  useEffect(() => {
    if (!acceptsImage) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            validateAndSelect(file);
            break;
          }
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [acceptsImage]);

  const validateAndSelect = (file: File) => {
    setError(null);
    let result: { valid: boolean; error?: string } = { valid: true, error: "" };

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext === "pdf" && acceptsPdf) {
      result = fileValidators.validatePDF(file);
    } else if (file.type.startsWith("image/") && acceptsImage) {
      result = fileValidators.validateImage(file);
    } else if (file.type.startsWith("audio/") && acceptsAudio) {
      result = fileValidators.validateAudio(file);
    } else {
      result = { valid: false, error: "Unsupported file type for this AI tool." };
    }

    if (!result.valid) {
      setError(result.error || "File verification failed.");
      return;
    }

    onFileSelect(file);
  };

  // Drag handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelect(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSelect(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    inputRef.current?.click();
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
        Attachment Upload
      </label>

      {!selectedFile ? (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={onButtonClick}
          className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 ${
            dragActive
              ? "border-primary bg-primary/5 scale-[0.99]"
              : "border-border bg-card hover:bg-muted/40"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={getAcceptString()}
            onChange={handleInputChange}
            className="hidden"
          />

          <div className="flex flex-col items-center gap-2">
            <div className="p-3 bg-muted border border-border rounded-full text-muted-foreground">
              <Upload className="h-6 w-6" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold text-foreground">
                Drag & Drop or click to upload
              </p>
              <p className="text-[10px] text-muted-foreground">
                Supports: {supportedTypes.join(", ").toUpperCase()}
              </p>
              {acceptsImage && (
                <p className="text-[9px] text-primary/80 italic">
                  Tip: You can paste screenshots directly with Ctrl+V
                </p>
              )}
            </div>
          </div>

          {error && (
            <p className="mt-3 text-[10px] text-error font-semibold animate-pulse">{error}</p>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* File Card */}
          <div className="p-3.5 border border-border bg-muted/20 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-card border border-border rounded-lg text-primary">
                {selectedFile.type.startsWith("image/") ? (
                  <ImageIcon className="h-4.5 w-4.5 text-accent" />
                ) : selectedFile.type.startsWith("audio/") ? (
                  <FileAudio className="h-4.5 w-4.5 text-success" />
                ) : (
                  <FileText className="h-4.5 w-4.5 text-primary" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground truncate max-w-[180px] sm:max-w-[280px]">
                  {selectedFile.name}
                </div>
                <div className="text-[9px] text-muted-foreground">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClear}
              disabled={loading}
              className="p-1.5 hover:bg-muted text-muted-foreground hover:text-error rounded-lg transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Progress Bar */}
          {loading && progress > 0 && progress < 100 && (
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-semibold text-muted-foreground">
                <span>Uploading/Processing file...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
