// src/components/tools/shared/color/ColorSettings.tsx

import React from "react";
import { Settings, Check } from "lucide-react";

export interface ColorSettingsState {
  precision: number;
  strictGamut: boolean;
  themeMode: "light" | "dark" | "system";
}

interface ColorSettingsProps {
  settings: ColorSettingsState;
  onChange: (settings: ColorSettingsState) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function ColorSettings({ settings, onChange, isOpen, onClose }: ColorSettingsProps) {
  if (!isOpen) return null;

  return (
    <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-border bg-card p-5 shadow-xl animate-in fade-in slide-in-from-top-3 duration-200">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Settings className="h-4.5 w-4.5 text-primary" />
          <span>Color Engine Settings</span>
        </h4>
        <button
          onClick={onClose}
          className="text-xs text-muted-foreground hover:text-foreground font-semibold"
        >
          Close
        </button>
      </div>

      <div className="space-y-4 pt-4">
        {/* Precision Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Decimal Precision ({settings.precision})
          </label>
          <div className="flex items-center gap-1.5">
            {[0, 2, 4, 6].map((p) => (
              <button
                key={p}
                onClick={() => onChange({ ...settings, precision: p })}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                  settings.precision === p
                    ? "bg-primary border-primary text-primary-foreground"
                    : "bg-muted/50 border-border text-foreground hover:bg-muted"
                }`}
              >
                {p}d
              </button>
            ))}
          </div>
        </div>

        {/* Gamut clipping toggle */}
        <div className="flex items-center justify-between py-2 border-t border-border/50">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-foreground">Strict Gamut Warning</p>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Flag out-of-range values in OKLCH/LAB spaces.
            </p>
          </div>
          <button
            onClick={() => onChange({ ...settings, strictGamut: !settings.strictGamut })}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              settings.strictGamut ? "bg-primary" : "bg-muted"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out ${
                settings.strictGamut ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* Theme mode preview selection */}
        <div className="space-y-1.5 border-t border-border/50 pt-3">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            UI Preview Theme
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(["light", "dark", "system"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => onChange({ ...settings, themeMode: mode })}
                className={`py-1.5 text-xs font-bold rounded-lg border capitalize transition-all ${
                  settings.themeMode === mode
                    ? "bg-primary/10 border-primary/20 text-primary"
                    : "bg-muted/50 border-border text-foreground hover:bg-muted"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
