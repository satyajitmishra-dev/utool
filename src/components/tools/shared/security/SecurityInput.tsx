// src/components/tools/shared/security/SecurityInput.tsx

import React, { useState } from "react";
import { Eye, EyeOff, Upload, File, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SecurityInputProps {
  toolSlug: string;
  value: string;
  onChange: (val: string) => void;
  onFileSelect?: (file: File) => void;
  selectedFile?: File | null;
  onClearFile?: () => void;
  onGeneratePassword?: () => void;
  placeholder?: string;
  error?: string;
}

export function SecurityInput({
  toolSlug,
  value,
  onChange,
  onFileSelect,
  selectedFile,
  onClearFile,
  onGeneratePassword,
  placeholder = "Enter input data...",
  error
}: SecurityInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // File Drag & Drop handlers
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
    
    if (e.dataTransfer.files && e.dataTransfer.files[0] && onFileSelect) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && onFileSelect) {
      onFileSelect(e.target.files[0]);
    }
  };

  const isPasswordTool = toolSlug === "password-strength" || toolSlug === "bcrypt-generator";
  const isHashTool = toolSlug === "hash-sha512";

  const [hashMode, setHashMode] = useState<"text" | "file">("text");

  return (
    <div className="space-y-4">
      
      {/* Title & Extra Tools Row */}
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Input Workspace</span>
        
        {/* Toggle file/text mode for SHA-512 */}
        {isHashTool && (
          <div className="flex bg-muted/40 p-0.5 rounded-lg border border-border/50 text-[10px] font-bold">
            <button
              onClick={() => {
                setHashMode("text");
                if (onClearFile) onClearFile();
              }}
              className={`px-2 py-1 rounded transition-all ${
                hashMode === "text" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Text Mode
            </button>
            <button
              onClick={() => {
                setHashMode("file");
                onChange(""); // clear text input
              }}
              className={`px-2 py-1 rounded transition-all ${
                hashMode === "file" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              File Mode
            </button>
          </div>
        )}

        {/* Generate Password Action for strength tool */}
        {toolSlug === "password-strength" && onGeneratePassword && (
          <button
            onClick={onGeneratePassword}
            className="text-primary hover:underline text-xs font-bold flex items-center gap-0.5"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Generate Password</span>
          </button>
        )}
      </div>

      {/* Input controls based on tool configuration */}
      {isPasswordTool ? (
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-card border border-border rounded-xl pl-4 pr-11 py-3 text-sm focus:outline-none focus:border-primary transition-all font-mono leading-relaxed"
            placeholder={placeholder}
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-3.5 text-muted-foreground hover:text-foreground transition-all"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      ) : isHashTool && hashMode === "file" ? (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-3xl transition-all ${
            dragActive ? "border-primary bg-primary/5" : "border-border/80 bg-muted/5 hover:border-border"
          }`}
        >
          {selectedFile ? (
            <div className="space-y-4 text-center">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-2xs">
                <File className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h5 className="text-xs font-bold text-foreground">{selectedFile.name}</h5>
                <p className="text-[10px] text-muted-foreground">{(selectedFile.size / 1024).toFixed(1)} KB</p>
              </div>
              {onClearFile && (
                <button
                  onClick={onClearFile}
                  className="px-3.5 py-1.5 rounded-lg border border-border bg-card text-xs font-bold text-red-500 hover:bg-red-500/5 transition-all"
                >
                  Remove File
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 text-center">
              <div className="h-10 w-10 rounded-full bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
                <Upload className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-foreground">Drag and drop file here</p>
                <p className="text-[10px] text-muted-foreground">or select a local file from disk</p>
              </div>
              <label className="inline-block px-4 py-2 rounded-xl bg-card border border-border text-xs font-bold hover:bg-muted cursor-pointer transition-all">
                Browse Files
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </div>
      ) : (
        <textarea
          rows={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-card border border-border rounded-2xl p-4 text-xs text-foreground focus:outline-none focus:border-primary transition-all font-mono leading-relaxed resize-y"
          placeholder={placeholder}
        />
      )}

      {/* Error message */}
      {error && (
        <p className="text-[11px] font-bold text-red-500">{error}</p>
      )}

    </div>
  );
}
export { Sparkles };
