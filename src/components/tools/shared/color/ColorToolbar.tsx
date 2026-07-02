// src/components/tools/shared/color/ColorToolbar.tsx

import React from "react";
import {
  Undo2,
  Redo2,
  RotateCcw,
  Share2,
  Settings,
  Code,
  History,
  Heart
} from "lucide-react";

interface ColorToolbarProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onShare: () => void;
  onToggleSettings: () => void;
  onToggleHistory: () => void;
  onToggleFavorites: () => void;
  onToggleExport: () => void;
  isHistoryOpen: boolean;
  isFavoritesOpen: boolean;
  isSettingsOpen: boolean;
}

export function ColorToolbar({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
  onShare,
  onToggleSettings,
  onToggleHistory,
  onToggleFavorites,
  onToggleExport,
  isHistoryOpen,
  isFavoritesOpen,
  isSettingsOpen
}: ColorToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 w-full">
      {/* Undo / Redo */}
      <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-xl border border-border/50">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo"
          className="p-2 rounded-lg text-foreground hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent transition-all"
        >
          <Undo2 className="h-4.5 w-4.5" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
          className="p-2 rounded-lg text-foreground hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent transition-all"
        >
          <Redo2 className="h-4.5 w-4.5" />
        </button>
        <div className="w-[1px] h-5 bg-border mx-1" />
        <button
          onClick={onReset}
          title="Reset Color"
          className="p-2 rounded-lg text-foreground hover:bg-muted transition-all"
        >
          <RotateCcw className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Utilities */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onToggleHistory}
          title="Toggle History"
          className={`p-2.5 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-bold ${
            isHistoryOpen
              ? "bg-primary/10 border-primary/20 text-primary"
              : "bg-card border-border text-foreground hover:bg-muted/50"
          }`}
        >
          <History className="h-4 w-4" />
          <span className="hidden sm:inline">History</span>
        </button>

        <button
          onClick={onToggleFavorites}
          title="Toggle Favorites"
          className={`p-2.5 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-bold ${
            isFavoritesOpen
              ? "bg-primary/10 border-primary/20 text-primary"
              : "bg-card border-border text-foreground hover:bg-muted/50"
          }`}
        >
          <Heart className="h-4 w-4" />
          <span className="hidden sm:inline">Favorites</span>
        </button>

        <button
          onClick={onToggleExport}
          title="Export Tokens"
          className="p-2.5 rounded-xl border bg-card border-border text-foreground hover:bg-muted/50 transition-all flex items-center gap-1.5 text-xs font-bold"
        >
          <Code className="h-4 w-4" />
          <span>Export</span>
        </button>

        <button
          onClick={onShare}
          title="Copy Share Link"
          className="p-2.5 rounded-xl border bg-card border-border text-foreground hover:bg-muted/50 transition-all flex items-center gap-1.5 text-xs font-bold"
        >
          <Share2 className="h-4 w-4" />
          <span className="hidden sm:inline">Share</span>
        </button>

        <div className="relative">
          <button
            onClick={onToggleSettings}
            title="Settings"
            className={`p-2.5 rounded-xl border transition-all flex items-center justify-center ${
              isSettingsOpen
                ? "bg-primary/10 border-primary/20 text-primary"
                : "bg-card border-border text-foreground hover:bg-muted/50"
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
