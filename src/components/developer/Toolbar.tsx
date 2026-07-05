// src/components/developer/Toolbar.tsx

import React from "react";
import {
  Undo,
  Redo,
  Copy,
  ClipboardCheck,
  RotateCcw,
  Sparkles,
  History,
  Star,
  Settings,
  Maximize2,
  Minimize2,
  WrapText,
  RefreshCw,
  FileCode2,
  CheckCircle2
} from "lucide-react";

interface DeveloperToolbarProps {
  onUndo?: () => void;
  onRedo?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
  onClear?: () => void;
  onReset?: () => void;
  onSwap?: () => void;
  onFullscreen?: () => void;
  onWordWrap?: () => void;
  onHistoryToggle?: () => void;
  onFavoritesToggle?: () => void;
  onExamplesToggle?: () => void;
  onSettingsToggle?: () => void;
  
  // Toolbar states
  canUndo?: boolean;
  canRedo?: boolean;
  isCopied?: boolean;
  isFullscreen?: boolean;
  isWordWrap?: boolean;
  isFavorite?: boolean;
  hasSwap?: boolean;
}

export function DeveloperToolbar({
  onUndo,
  onRedo,
  onCopy,
  onPaste,
  onClear,
  onReset,
  onSwap,
  onFullscreen,
  onWordWrap,
  onHistoryToggle,
  onFavoritesToggle,
  onExamplesToggle,
  onSettingsToggle,
  
  canUndo = false,
  canRedo = false,
  isCopied = false,
  isFullscreen = false,
  isWordWrap = true,
  isFavorite = false,
  hasSwap = false
}: DeveloperToolbarProps) {
  return (
    <div className="flex flex-wrap gap-2 items-center justify-between border border-border bg-card/40 rounded-2xl p-3 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
      {/* Group A: Edit manipulations */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo last change"
          className="p-2 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground disabled:opacity-40 disabled:hover:bg-transparent transition-all"
        >
          <Undo className="h-4 w-4" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo change"
          className="p-2 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground disabled:opacity-40 disabled:hover:bg-transparent transition-all"
        >
          <Redo className="h-4 w-4" />
        </button>
        <div className="h-5 w-[1px] bg-border/60 mx-1" />
        <button
          onClick={onCopy}
          title="Copy Output"
          aria-label="Copy tool result output"
          className="flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
        >
          {isCopied ? (
            <>
              <ClipboardCheck className="h-4 w-4 text-success" />
              <span className="text-success">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>Copy</span>
            </>
          )}
        </button>
        <button
          onClick={onPaste}
          title="Paste from Clipboard"
          aria-label="Paste input text"
          className="p-2 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
        >
          <ClipboardCheck className="h-4 w-4" />
        </button>
        <button
          onClick={onClear}
          title="Clear inputs and outputs"
          aria-label="Clear all content"
          className="px-3 py-2 text-xs font-semibold rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
        >
          Clear
        </button>
        {hasSwap && (
          <button
            onClick={onSwap}
            title="Swap input and output"
            aria-label="Swap panels"
            className="p-2 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Group B: Sidebars and configuration hooks */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onWordWrap}
          title="Toggle Word Wrap"
          aria-label="Toggle editor text word wrap"
          className={`p-2 rounded-xl border transition-all ${
            isWordWrap 
              ? "border-primary/30 bg-primary/10 text-primary" 
              : "border-border/60 text-muted-foreground hover:bg-muted/40"
          }`}
        >
          <WrapText className="h-4 w-4" />
        </button>
        <button
          onClick={onFullscreen}
          title="Toggle Fullscreen Editor"
          aria-label="Toggle fullscreen mode"
          className="p-2 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
        <div className="h-5 w-[1px] bg-border/60 mx-1" />
        <button
          onClick={onFavoritesToggle}
          title="Add to Favorites"
          aria-label="Favorite this tool"
          className={`p-2 rounded-xl border transition-all ${
            isFavorite 
              ? "border-amber-400/30 bg-amber-400/10 text-amber-500" 
              : "border-border/60 text-muted-foreground hover:bg-muted/40"
          }`}
        >
          <Star className="h-4 w-4 fill-current" style={{ fillOpacity: isFavorite ? 1 : 0 }} />
        </button>
        <button
          onClick={onExamplesToggle}
          title="Show Quick Examples"
          aria-label="Open examples panel"
          className="p-2 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
        >
          <Sparkles className="h-4 w-4" />
        </button>
        <button
          onClick={onHistoryToggle}
          title="View Action History Logs"
          aria-label="Open run history logs"
          className="p-2 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
        >
          <History className="h-4 w-4" />
        </button>
        <button
          onClick={onSettingsToggle}
          title="Workspace Preferences"
          aria-label="Open workspace preferences"
          className="p-2 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
        >
          <Settings className="h-4 w-4" />
        </button>
        <button
          onClick={onReset}
          title="Reset tool configurations"
          aria-label="Reset configurations"
          className="p-2 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
