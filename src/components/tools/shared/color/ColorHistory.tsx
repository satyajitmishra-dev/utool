// src/components/tools/shared/color/ColorHistory.tsx

import React, { useState, useEffect } from "react";
import { History, Trash2, Check, Copy } from "lucide-react";
import { getRecentColors, getRecentPalettes, clearRecentColors, clearRecentPalettes, ColorHistoryItem, PaletteHistoryItem } from "@/lib/color/history";
import { copyToClipboard } from "@/lib/color/clipboard";

interface ColorHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectColor: (color: any) => void;
  onSelectPalette: (colors: any[]) => void;
  triggerRefresh: number; // Increment to force read history
}

export function ColorHistory({
  isOpen,
  onClose,
  onSelectColor,
  onSelectPalette,
  triggerRefresh
}: ColorHistoryProps) {
  const [recentColors, setRecentColors] = useState<ColorHistoryItem[]>([]);
  const [recentPalettes, setRecentPalettes] = useState<PaletteHistoryItem[]>([]);
  const [activeTab, setActiveTab] = useState<"colors" | "palettes">("colors");

  useEffect(() => {
    if (isOpen) {
      setRecentColors(getRecentColors());
      setRecentPalettes(getRecentPalettes());
    }
  }, [isOpen, triggerRefresh]);

  if (!isOpen) return null;

  const handleClear = () => {
    if (activeTab === "colors") {
      clearRecentColors();
      setRecentColors([]);
    } else {
      clearRecentPalettes();
      setRecentPalettes([]);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-80 bg-card border-l border-border shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-primary" />
          <span className="font-bold text-foreground">Recent Activity</span>
        </div>
        <button
          onClick={onClose}
          className="text-xs text-muted-foreground hover:text-foreground font-semibold"
        >
          Close
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border bg-muted/30">
        <button
          onClick={() => setActiveTab("colors")}
          className={`flex-1 py-2.5 text-xs font-bold border-b-2 transition-all ${
            activeTab === "colors"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Colors
        </button>
        <button
          onClick={() => setActiveTab("palettes")}
          className={`flex-1 py-2.5 text-xs font-bold border-b-2 transition-all ${
            activeTab === "palettes"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Palettes
        </button>
      </div>

      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === "colors" ? (
          recentColors.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">No recent colors.</div>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {recentColors.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onSelectColor(item.rgba)}
                  title={item.hex}
                  className="aspect-square rounded-xl border border-border/80 shadow-xs relative overflow-hidden group hover:scale-105 transition-all"
                  style={{ backgroundColor: item.hex }}
                >
                  <span className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] text-white font-bold transition-all">
                    Load
                  </span>
                </button>
              ))}
            </div>
          )
        ) : (
          recentPalettes.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">No recent palettes.</div>
          ) : (
            <div className="space-y-3">
              {recentPalettes.map((item) => (
                <div
                  key={item.id}
                  className="p-2 border border-border/80 rounded-xl bg-muted/20 space-y-2 hover:border-border transition-all"
                >
                  <div className="flex h-8 rounded-lg overflow-hidden border border-border/50">
                    {item.rgbas.map((rgba, idx) => (
                      <button
                        key={idx}
                        onClick={() => onSelectColor(rgba)}
                        className="flex-1 hover:scale-105 transition-all"
                        style={{ backgroundColor: item.hexes[idx] }}
                        title={item.hexes[idx]}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium px-1">
                    <span>{item.hexes.length} colors</span>
                    <button
                      onClick={() => onSelectPalette(item.rgbas)}
                      className="text-primary font-bold hover:underline"
                    >
                      Use Palette
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* Footer / Clear Action */}
      {(activeTab === "colors" ? recentColors.length > 0 : recentPalettes.length > 0) && (
        <div className="p-4 border-t border-border bg-muted/10">
          <button
            onClick={handleClear}
            className="w-full py-2.5 rounded-xl border border-red-500/10 text-red-500 hover:bg-red-500/5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear History</span>
          </button>
        </div>
      )}
    </div>
  );
}
