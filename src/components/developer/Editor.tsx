// src/components/developer/Editor.tsx

import React, { useRef, useState } from "react";
import { Upload, Camera, FileText, Sparkles, X, Image as ImageIcon } from "lucide-react";

interface DeveloperEditorProps {
  toolSlug: string;
  inputType: "text" | "file" | "image" | "cron" | "color" | "jwt" | "subnet" | "dns" | "ip" | "json" | "compare";
  value: any;
  onChange: (val: any) => void;
  wordWrap?: boolean;
  fontSize?: number;
  
  // File upload state
  fileProgress?: number;
  onFileSelect?: (file: File) => void;
}

export function DeveloperEditor({
  toolSlug,
  inputType,
  value,
  onChange,
  wordWrap = true,
  fontSize = 14,
  fileProgress = -1,
  onFileSelect
}: DeveloperEditorProps) {
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Trigger file dialog
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const startCamera = async () => {
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert("Failed to access camera: " + err);
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvas.toDataURL("image/png");
        onChange(dataUrl);
      }
      stopCamera();
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (inputType === "image" || inputType === "file") {
      const file = e.dataTransfer.files[0];
      if (file && onFileSelect) {
        onFileSelect(file);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onFileSelect) {
      onFileSelect(file);
    }
  };

  // Render text editor
  if (inputType === "text" || inputType === "jwt" || inputType === "dns" || inputType === "ip" || inputType === "json") {
    const lines = (typeof value === "string" ? value : "").split("\n");
    return (
      <div className="flex-1 border border-border/80 bg-card/25 rounded-2xl p-4 flex flex-col min-h-[300px]">
        <div className="flex items-center justify-between mb-2 text-xs font-bold text-muted-foreground select-none">
          <span>Input Panel</span>
          <span>{lines.length} lines</span>
        </div>
        <textarea
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Enter input here...\ne.g. for ${toolSlug}`}
          style={{ fontSize: `${fontSize}px` }}
          className={`flex-1 w-full h-full bg-transparent resize-none focus:outline-none text-foreground font-mono leading-relaxed border-none scrollbar-thin ${
            wordWrap ? "white-space-pre-wrap" : "overflow-x-auto whitespace-pre"
          }`}
        />
      </div>
    );
  }

  // Render side-by-side JSON Compare editor
  if (inputType === "compare") {
    const orgVal = value?.original || "";
    const modVal = value?.modified || "";
    return (
      <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-[350px]">
        {/* Left: Original JSON */}
        <div className="flex-1 border border-border/80 bg-card/25 rounded-2xl p-4 flex flex-col">
          <div className="text-xs font-bold text-muted-foreground mb-2 select-none">Original JSON Payload</div>
          <textarea
            value={orgVal}
            onChange={(e) => onChange({ ...value, original: e.target.value })}
            placeholder='{\n  "name": "Original JSON"\n}'
            className="flex-1 w-full bg-transparent resize-none focus:outline-none text-foreground font-mono text-xs leading-relaxed border-none scrollbar-thin"
          />
        </div>

        {/* Right: Modified JSON */}
        <div className="flex-1 border border-border/80 bg-card/25 rounded-2xl p-4 flex flex-col">
          <div className="text-xs font-bold text-muted-foreground mb-2 select-none">Modified JSON Payload</div>
          <textarea
            value={modVal}
            onChange={(e) => onChange({ ...value, modified: e.target.value })}
            placeholder='{\n  "name": "Modified JSON"\n}'
            className="flex-1 w-full bg-transparent resize-none focus:outline-none text-foreground font-mono text-xs leading-relaxed border-none scrollbar-thin"
          />
        </div>
      </div>
    );
  }

  // Render Image Input
  if (inputType === "image") {
    return (
      <div
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="flex-1 border-2 border-dashed border-border/80 hover:border-primary/40 bg-card/25 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-4 transition-all min-h-[300px]"
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          className="hidden"
        />

        {cameraActive ? (
          <div className="relative w-full max-w-sm rounded-xl overflow-hidden bg-black flex flex-col gap-2 p-2">
            <video ref={videoRef} autoPlay playsInline className="w-full h-auto rounded-lg" />
            <div className="flex justify-end gap-2 shrink-0">
              <button
                onClick={stopCamera}
                className="px-3 py-1 bg-muted hover:bg-muted/80 text-foreground font-bold rounded-lg text-xs"
              >
                Cancel
              </button>
              <button
                onClick={capturePhoto}
                className="px-3 py-1 bg-primary text-primary-foreground font-bold rounded-lg text-xs"
              >
                Capture Photo
              </button>
            </div>
          </div>
        ) : typeof value === "string" && value.startsWith("data:image") ? (
          <div className="relative max-w-xs group border border-border rounded-xl p-2 bg-muted/40">
            <img src={value} alt="Preview thumbnail" className="max-h-48 w-auto rounded-lg" />
            <button
              onClick={() => onChange("")}
              className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground hover:bg-destructive/95 rounded-full border border-border/20 shadow-md transition-all"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-muted/30 border border-border/60 rounded-full w-16 h-16 flex items-center justify-center mx-auto text-muted-foreground group-hover:text-primary transition-all">
              <ImageIcon className="h-8 w-8" />
            </div>
            <div className="text-xs font-semibold">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-primary hover:underline font-bold"
              >
                Browse Image File
              </button>{" "}
              or Drag & Drop Here
              <div className="text-[10px] text-muted-foreground mt-1 font-medium">
                Supports PNG, JPEG, WEBP, GIF, SVG, BMP, ICO, and HEIC
              </div>
            </div>

            <button
              onClick={startCamera}
              className="flex items-center gap-1.5 px-4 py-2 border border-border/80 hover:bg-muted/40 text-muted-foreground font-bold rounded-xl transition-all text-xs mx-auto"
            >
              <Camera className="h-4 w-4" />
              Use Webcam Camera
            </button>
          </div>
        )}
      </div>
    );
  }

  // Render File Input
  if (inputType === "file") {
    return (
      <div
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="flex-1 border-2 border-dashed border-border/80 hover:border-primary/40 bg-card/25 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-4 transition-all min-h-[300px]"
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="space-y-4">
          <div className="p-4 bg-muted/30 border border-border/60 rounded-full w-16 h-16 flex items-center justify-center mx-auto text-muted-foreground">
            <FileText className="h-8 w-8" />
          </div>

          <div className="text-xs font-semibold">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-primary hover:underline font-bold"
            >
              Browse Local File
            </button>{" "}
            or Drag & Drop
            <div className="text-[10px] text-muted-foreground mt-1 font-medium">
              Files are processed 100% locally in browser buffers
            </div>
          </div>

          {fileProgress >= 0 && (
            <div className="w-full max-w-xs mx-auto space-y-2 select-none">
              <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                <span>Streaming Hashing</span>
                <span>{fileProgress}%</span>
              </div>
              <div className="w-full bg-muted border border-border/60 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full transition-all duration-100"
                  style={{ width: `${fileProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
