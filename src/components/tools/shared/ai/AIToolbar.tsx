"use client";

import React from "react";
import { Trash2, Clipboard, Save, HelpCircle, Sliders } from "lucide-react";

interface AIToolbarProps {
  toolbarConfig: string[];
  onClear: () => void;
  onPaste?: () => void;
  onSaveDraft?: () => void;
  onToggleSettings?: () => void;
  settingsOpen?: boolean;
}

export function AIToolbar({
  toolbarConfig,
  onClear,
  onPaste,
  onSaveDraft,
  onToggleSettings,
  settingsOpen
}: AIToolbarProps) {
  const showClear = toolbarConfig.includes("clear");
  const showPaste = toolbarConfig.includes("paste");
  const showSave = toolbarConfig.includes("save-draft");

  const handlePasteClick = async () => {
    if (!onPaste) return;
    try {
      const text = await navigator.clipboard.readText();
      if (text) onPaste();
    } catch (_) {
      // Browser permissions denied
    }
  };

  return (
    <div className="flex items-center justify-between border-b border-border pb-2.5 mb-4">
      <div className="flex items-center gap-1.5">
        {showClear && (
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground hover:text-error hover:bg-error/5 rounded-lg transition-all duration-150"
            title="Clear all fields"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline font-semibold">Clear</span>
          </button>
        )}

        {showPaste && onPaste && (
          <button
            type="button"
            onClick={handlePasteClick}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-all duration-150"
            title="Paste from clipboard"
          >
            <Clipboard className="h-3.5 w-3.5" />
            <span className="hidden sm:inline font-semibold">Paste</span>
          </button>
        )}

        {showSave && onSaveDraft && (
          <button
            type="button"
            onClick={onSaveDraft}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-all duration-150"
            title="Save draft layout"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline font-semibold">Save Draft</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-1">
        {onToggleSettings && (
          <button
            type="button"
            onClick={onToggleSettings}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg transition-all duration-150 ${
              settingsOpen
                ? "bg-primary/10 text-primary border border-primary/20"
                : "text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent"
            }`}
            title="Toggle advanced model settings"
          >
            <Sliders className="h-3.5 w-3.5" />
            <span className="font-semibold">Advanced Settings</span>
          </button>
        )}
      </div>
    </div>
  );
}
