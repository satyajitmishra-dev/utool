// src/components/developer/Settings.tsx

import React from "react";
import { X, Settings, Check } from "lucide-react";
import { DeveloperSettingsState } from "@/lib/developer/settings";

interface DeveloperSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  settings: DeveloperSettingsState;
  onSaveSettings: (settings: Partial<DeveloperSettingsState>) => void;
}

export function DeveloperSettings({ isOpen, onClose, settings, onSaveSettings }: DeveloperSettingsProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm transition-all duration-200">
      <div className="relative w-full max-w-md border border-border bg-card rounded-2xl p-6 shadow-xl animate-in fade-in-50 zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 pb-4 mb-4">
          <div className="flex items-center gap-2">
            <Settings className="h-4.5 w-4.5 text-primary" />
            <h3 className="text-sm font-bold text-foreground">Workspace Preferences</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Options Form */}
        <div className="space-y-4 text-xs font-semibold">
          {/* 1. Font Size */}
          <div className="space-y-2">
            <label htmlFor="pref-font-size" className="text-muted-foreground">Editor Font Size</label>
            <select
              id="pref-font-size"
              value={settings.fontSize}
              onChange={(e) => onSaveSettings({ fontSize: Number(e.target.value) })}
              className="w-full p-2 bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground"
            >
              <option value={12}>12px (Small)</option>
              <option value={14}>14px (Medium)</option>
              <option value={16}>16px (Large)</option>
              <option value={18}>18px (Extra Large)</option>
            </select>
          </div>

          {/* 2. Indentation Size */}
          <div className="space-y-2">
            <label htmlFor="pref-indent-size" className="text-muted-foreground">Default Code Indent Spaces</label>
            <select
              id="pref-indent-size"
              value={settings.indentSize}
              onChange={(e) => onSaveSettings({ indentSize: Number(e.target.value) })}
              className="w-full p-2 bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground"
            >
              <option value={2}>2 Spaces</option>
              <option value={4}>4 Spaces</option>
              <option value={8}>8 Spaces</option>
            </select>
          </div>

          {/* 3. Toggles */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label htmlFor="pref-word-wrap" className="text-muted-foreground select-none cursor-pointer">Enable Word Wrap by Default</label>
              <input
                id="pref-word-wrap"
                type="checkbox"
                checked={settings.wordWrap}
                onChange={(e) => onSaveSettings({ wordWrap: e.target.checked })}
                className="h-4 w-4 rounded border-border/80 text-primary focus:ring-primary/40"
              />
            </div>

            <div className="flex items-center justify-between">
              <label htmlFor="pref-clear-switch" className="text-muted-foreground select-none cursor-pointer">Clear Inputs when switching tools</label>
              <input
                id="pref-clear-switch"
                type="checkbox"
                checked={settings.clearOnSwitch}
                onChange={(e) => onSaveSettings({ clearOnSwitch: e.target.checked })}
                className="h-4 w-4 rounded border-border/80 text-primary focus:ring-primary/40"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-border/80 pt-4 mt-6">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground font-bold rounded-xl hover:bg-primary/95 transition-all text-xs"
          >
            <Check className="h-4 w-4" />
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  );
}
