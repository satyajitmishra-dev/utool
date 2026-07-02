// src/components/tools/shared/security/SecurityToolbar.tsx

import React from "react";
import { Undo2, Redo2, RotateCcw, Share2, Download, Settings, History, Heart } from "lucide-react";

interface SecurityToolbarProps {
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

export function SecurityToolbar({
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
}: SecurityToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between p-3 border border-border/80 rounded-2xl bg-card/50 gap-2 shrink-0 shadow-2xs">
      
      {/* Undo/Redo/Reset Left Actions */}
      <div className="flex items-center gap-1">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-2 rounded-xl border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 transition-all"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-2 rounded-xl border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 transition-all"
          title="Redo (Ctrl+Y)"
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <button
          onClick={onReset}
          className="p-2 rounded-xl border border-border bg-card text-foreground hover:bg-muted transition-all"
          title="Reset Parameters"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* Control Actions Right */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onToggleHistory}
          className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1 ${
            isHistoryOpen ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Recents</span>
        </button>
        <button
          onClick={onToggleFavorites}
          className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1 ${
            isFavoritesOpen ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <Heart className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Favorites</span>
        </button>
        <button
          onClick={onToggleSettings}
          className={`p-2 rounded-xl border text-xs font-bold transition-all ${
            isSettingsOpen ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
          title="Configuration Settings"
        >
          <Settings className="h-4 w-4" />
        </button>
        <button
          onClick={onToggleExport}
          className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/95 transition-all shadow-xs flex items-center gap-1"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export</span>
        </button>
        <button
          onClick={onShare}
          className="p-2 rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
          title="Share Tool Configuration"
        >
          <Share2 className="h-4 w-4" />
        </button>
      </div>

    </div>
  );
}
