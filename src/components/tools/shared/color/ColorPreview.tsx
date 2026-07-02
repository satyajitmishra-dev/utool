// src/components/tools/shared/color/ColorPreview.tsx

import React, { useState } from "react";
import { Copy, Check, RotateCw, Undo, Redo } from "lucide-react";
import { RGBA, rgbToHex } from "@/lib/color/converters";
import { copyToClipboard } from "@/lib/color/clipboard";

interface ColorPreviewProps {
  color: RGBA;
  onSwap?: () => void;
  onReset?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

export function ColorPreview({
  color,
  onSwap,
  onReset,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false
}: ColorPreviewProps) {
  const [copied, setCopied] = useState(false);
  const hex = rgbToHex(color);

  const handleCopy = async () => {
    const success = await copyToClipboard(hex, "Hex color");
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="border border-border rounded-3xl p-6 bg-card space-y-4 shadow-sm relative overflow-hidden">
      {/* Background glass effect element */}
      <div className="absolute -top-12 -right-12 w-40 h-40 bg-primary/5 rounded-full blur-3xl -z-10" />

      {/* Large swatch */}
      <div
        className="w-full h-32 rounded-2xl border border-border shadow-inner relative flex items-end justify-between p-4 group overflow-hidden"
        style={{
          backgroundColor: hex
        }}
      >
        {/* Transparent grid check pattern in background for alpha indicator */}
        <div
          className="absolute inset-0 -z-20"
          style={{
            backgroundImage: "linear-gradient(45deg, #eee 25%, transparent 25%), linear-gradient(-45deg, #eee 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #eee 75%), linear-gradient(-45deg, transparent 75%, #eee 75%)",
            backgroundSize: "16px 16px",
            backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px"
          }}
        />
        
        {/* Overlay showing contrast-aware text */}
        <span
          className="px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold bg-black/40 backdrop-blur-md text-white border border-white/10 shadow-xs"
        >
          {hex}
        </span>

        {/* Swatch-specific triggers */}
        <button
          onClick={handleCopy}
          className="p-2 rounded-lg bg-black/40 backdrop-blur-md hover:bg-black/60 text-white border border-white/10 shadow-xs transition-all flex items-center justify-center"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>

      {/* Action Buttons Row */}
      <div className="flex gap-2 w-full">
        {onSwap && (
          <button
            onClick={onSwap}
            className="flex-1 py-2 text-xs font-bold rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-all"
          >
            Swap Color
          </button>
        )}
        
        {onReset && (
          <button
            onClick={onReset}
            className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all flex items-center justify-center"
            title="Reset"
          >
            <RotateCw className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
