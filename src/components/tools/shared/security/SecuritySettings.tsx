// src/components/tools/shared/security/SecuritySettings.tsx

import React from "react";
import { X, ShieldAlert } from "lucide-react";

export interface SecuritySettingsState {
  bcryptRounds: number;
  hashUppercase: boolean;
  htmlEncodeReservedOnly: boolean;
  htmlEncodeFormat: "named" | "decimal" | "hex";
  passwordGeneratorWords: number;
  autoCopyResult: boolean;
}

interface SecuritySettingsProps {
  settings: SecuritySettingsState;
  onChange: (settings: SecuritySettingsState) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function SecuritySettings({
  settings,
  onChange,
  isOpen,
  onClose
}: SecuritySettingsProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-foreground">Workspace Preferences</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content Settings List */}
        <div className="p-5 space-y-5 max-h-[60vh] overflow-y-auto">
          
          {/* Bcrypt Cost Factor rounds */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground">Bcrypt Cost Rounds</label>
            <select
              value={settings.bcryptRounds}
              onChange={(e) => onChange({ ...settings, bcryptRounds: parseInt(e.target.value, 10) })}
              className="w-full bg-card border border-border rounded-xl p-2.5 text-xs text-foreground focus:outline-none focus:border-primary"
            >
              {[8, 10, 12, 14, 16].map(r => (
                <option key={r} value={r}>{r} rounds (2^{r} loops)</option>
              ))}
            </select>
            <p className="text-[10px] text-muted-foreground">Higher rounds increase resistance to cracking but take longer to calculate.</p>
          </div>

          {/* Hash formatting uppercase */}
          <div className="flex items-center justify-between py-2 border-t border-border/40">
            <div className="space-y-0.5 pr-2">
              <label className="text-xs font-bold text-foreground">Uppercase Hashes</label>
              <p className="text-[10px] text-muted-foreground">Format SHA checksum hashes in UPPERCASE letters.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.hashUppercase}
              onChange={(e) => onChange({ ...settings, hashUppercase: e.target.checked })}
              className="h-4.5 w-4.5 rounded border-border text-primary focus:ring-primary cursor-pointer"
            />
          </div>

          {/* HTML Encode Format */}
          <div className="space-y-1.5 border-t border-border/40 pt-3">
            <label className="text-xs font-bold text-muted-foreground">HTML Escape Output Style</label>
            <select
              value={settings.htmlEncodeFormat}
              onChange={(e) => onChange({ ...settings, htmlEncodeFormat: e.target.value as any })}
              className="w-full bg-card border border-border rounded-xl p-2.5 text-xs text-foreground focus:outline-none focus:border-primary"
            >
              <option value="named">Named Entities (&amp;lt;, &amp;quot;)</option>
              <option value="decimal">Decimal codes (&amp;#60;, &amp;#34;)</option>
              <option value="hex">Hex codes (&amp;#x3C;, &amp;#x22;)</option>
            </select>
          </div>

          {/* HTML Encode mode */}
          <div className="flex items-center justify-between py-2 border-t border-border/40">
            <div className="space-y-0.5 pr-2">
              <label className="text-xs font-bold text-foreground">Encode Reserved Characters Only</label>
              <p className="text-[10px] text-muted-foreground">Encode only markup brackets and tags. Keep plain letters unmodified.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.htmlEncodeReservedOnly}
              onChange={(e) => onChange({ ...settings, htmlEncodeReservedOnly: e.target.checked })}
              className="h-4.5 w-4.5 rounded border-border text-primary focus:ring-primary cursor-pointer"
            />
          </div>

          {/* Passphrase Words count */}
          <div className="space-y-1.5 border-t border-border/40 pt-3">
            <label className="text-xs font-bold text-muted-foreground">Diceware Passphrase Words Count</label>
            <select
              value={settings.passwordGeneratorWords}
              onChange={(e) => onChange({ ...settings, passwordGeneratorWords: parseInt(e.target.value, 10) })}
              className="w-full bg-card border border-border rounded-xl p-2.5 text-xs text-foreground focus:outline-none focus:border-primary"
            >
              {[3, 4, 5, 6, 8].map(w => (
                <option key={w} value={w}>{w} words</option>
              ))}
            </select>
          </div>

          {/* Auto Copy */}
          <div className="flex items-center justify-between py-2 border-t border-border/40">
            <div className="space-y-0.5 pr-2">
              <label className="text-xs font-bold text-foreground">Auto-Copy to Clipboard</label>
              <p className="text-[10px] text-muted-foreground">Automatically copy output to clipboard when calculation completes.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoCopyResult}
              onChange={(e) => onChange({ ...settings, autoCopyResult: e.target.checked })}
              className="h-4.5 w-4.5 rounded border-border text-primary focus:ring-primary cursor-pointer"
            />
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-muted/20 border-t border-border/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-xs"
          >
            Apply Preferences
          </button>
        </div>

      </div>
    </div>
  );
}
