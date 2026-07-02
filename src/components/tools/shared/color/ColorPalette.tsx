// src/components/tools/shared/color/ColorPalette.tsx

import React, { useState, useEffect } from "react";
import { Lock, Unlock, Shuffle, RefreshCw, Heart, Copy, Check } from "lucide-react";
import { ColorState } from "@/lib/color/engine";
import { getTints, getShades, getTones, getOpacityVariants, getTailwindPalette, PaletteColor, generateRandomPalette, regenerateUnlockedColors, shufflePalette } from "@/lib/color/palette";
import { rgbToHex, RGBA } from "@/lib/color/converters";
import { addFavoritePalette } from "@/lib/color/favorites";
import { copyToClipboard } from "@/lib/color/clipboard";

interface ColorPaletteProps {
  colorState: ColorState;
  onSelectColor: (rgba: RGBA) => void;
  triggerFavoritesRefresh?: () => void;
}

export function ColorPalette({
  colorState,
  onSelectColor,
  triggerFavoritesRefresh
}: ColorPaletteProps) {
  const [activeSubTab, setActiveSubTab] = useState<"shades" | "harmonies" | "custom">("shades");
  
  // Custom Palette Builder state
  const [customPalette, setCustomPalette] = useState<PaletteColor[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedTw, setCopiedTw] = useState(false);

  // Initialize custom palette from harmonies if empty
  useEffect(() => {
    if (customPalette.length === 0) {
      handleRegenerateAll();
    }
  }, []);

  const handleRegenerateAll = () => {
    setCustomPalette(generateRandomPalette(5));
  };

  const handleRegenerateUnlocked = () => {
    setCustomPalette(prev => regenerateUnlockedColors(prev));
  };

  const handleShuffle = () => {
    setCustomPalette(prev => shufflePalette(prev));
  };

  const handleToggleLock = (idx: number) => {
    setCustomPalette(prev =>
      prev.map((item, i) => (i === idx ? { ...item, locked: !item.locked } : item))
    );
  };

  const handleSavePalette = () => {
    const rgbas = customPalette.map(item => item.rgba);
    addFavoritePalette(rgbas, `Palette ${new Date().toLocaleDateString()}`);
    if (triggerFavoritesRefresh) {
      triggerFavoritesRefresh();
    }
  };

  const handleCopyHex = async (hex: string, idx: number) => {
    const success = await copyToClipboard(hex, "Color");
    if (success) {
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2000);
    }
  };

  // Generate lists
  const tints = getTints(colorState.rgba, 10);
  const shades = getShades(colorState.rgba, 10);
  const tones = getTones(colorState.rgba, 10);
  const opacities = getOpacityVariants(colorState.rgba);
  const tailwindPal = getTailwindPalette(colorState.rgba);

  // Harmonies List
  const harmoniesList = [
    { name: "Complementary", type: "complementary" as const },
    { name: "Split Complementary", type: "split" as const },
    { name: "Triadic", type: "triadic" as const },
    { name: "Tetradic", type: "tetradic" as const },
    { name: "Square", type: "square" as const },
    { name: "Analogous", type: "analogous" as const },
    { name: "Monochromatic", type: "monochromatic" as const }
  ];

  // Tailwind configuration export snippet
  const getTailwindSnippet = () => {
    let snippet = "colors: {\n  primary: {\n";
    Object.entries(tailwindPal).forEach(([step, val]) => {
      snippet += `    ${step}: "${rgbToHex(val)}",\n`;
    });
    snippet += "  }\n}";
    return snippet;
  };

  const handleCopyTailwind = async () => {
    const success = await copyToClipboard(getTailwindSnippet(), "Tailwind Config");
    if (success) {
      setCopiedTw(true);
      setTimeout(() => setCopiedTw(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Selectors */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveSubTab("shades")}
          className={`pb-3 text-xs font-bold border-b-2 px-4 transition-all ${
            activeSubTab === "shades"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Tints & Shades
        </button>
        <button
          onClick={() => setActiveSubTab("harmonies")}
          className={`pb-3 text-xs font-bold border-b-2 px-4 transition-all ${
            activeSubTab === "harmonies"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Harmonies
        </button>
        <button
          onClick={() => setActiveSubTab("custom")}
          className={`pb-3 text-xs font-bold border-b-2 px-4 transition-all ${
            activeSubTab === "custom"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Palette Generator
        </button>
      </div>

      {/* Shades tab */}
      {activeSubTab === "shades" && (
        <div className="space-y-6">
          {/* Tints */}
          <div className="space-y-2">
            <h5 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Tints (Add White)</h5>
            <div className="grid grid-cols-10 h-10 rounded-xl overflow-hidden border border-border/60">
              {tints.map((c, idx) => (
                <button
                  key={idx}
                  onClick={() => onSelectColor(c)}
                  style={{ backgroundColor: rgbToHex(c) }}
                  className="w-full h-full hover:scale-110 transition-all"
                  title={`Tint ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Shades */}
          <div className="space-y-2">
            <h5 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Shades (Add Black)</h5>
            <div className="grid grid-cols-10 h-10 rounded-xl overflow-hidden border border-border/60">
              {shades.map((c, idx) => (
                <button
                  key={idx}
                  onClick={() => onSelectColor(c)}
                  style={{ backgroundColor: rgbToHex(c) }}
                  className="w-full h-full hover:scale-110 transition-all"
                  title={`Shade ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Tones */}
          <div className="space-y-2">
            <h5 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Tones (Add Gray)</h5>
            <div className="grid grid-cols-10 h-10 rounded-xl overflow-hidden border border-border/60">
              {tones.map((c, idx) => (
                <button
                  key={idx}
                  onClick={() => onSelectColor(c)}
                  style={{ backgroundColor: rgbToHex(c) }}
                  className="w-full h-full hover:scale-110 transition-all"
                  title={`Tone ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Opacities */}
          <div className="space-y-2">
            <h5 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Opacity Variants</h5>
            <div className="grid grid-cols-12 h-10 rounded-xl overflow-hidden border border-border/60">
              {opacities.map((c, idx) => (
                <button
                  key={idx}
                  onClick={() => onSelectColor(c)}
                  style={{ backgroundColor: rgbToHex(c), opacity: c.a }}
                  className="w-full h-full hover:scale-110 transition-all"
                  title={`Opacity ${Math.round(c.a * 100)}%`}
                />
              ))}
            </div>
          </div>

          {/* Tailwind Compatible Grid */}
          <div className="border border-border rounded-2xl p-5 bg-card/30 space-y-4">
            <div className="flex justify-between items-center">
              <h5 className="text-xs font-bold text-foreground">Tailwind Compatible Palette</h5>
              <button
                onClick={handleCopyTailwind}
                className="py-1.5 px-3 rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-all flex items-center gap-1 text-xs font-bold"
              >
                {copiedTw ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>Copy Config</span>
              </button>
            </div>
            <div className="grid grid-cols-11 h-12 rounded-xl overflow-hidden border border-border">
              {Object.entries(tailwindPal).map(([step, val]) => (
                <button
                  key={step}
                  onClick={() => onSelectColor(val)}
                  style={{ backgroundColor: rgbToHex(val) }}
                  className="w-full h-full hover:scale-110 transition-all flex flex-col justify-end p-1 text-[8px] font-bold text-white/70 hover:text-white"
                  title={`${step}: ${rgbToHex(val)}`}
                >
                  <span className="hidden sm:inline bg-black/40 px-0.5 rounded text-center w-full">{step}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Harmonies tab */}
      {activeSubTab === "harmonies" && (
        <div className="space-y-5">
          {harmoniesList.map((harmony) => {
            // Import dynamically or fetch from local palette
            const { getHarmony } = require("@/lib/color/palette");
            const colors = getHarmony(colorState.rgba, harmony.type);
            return (
              <div key={harmony.type} className="border border-border/80 rounded-2xl p-4 bg-card/20 space-y-2">
                <span className="text-xs font-bold text-foreground">{harmony.name}</span>
                <div className="flex h-10 rounded-xl overflow-hidden border border-border">
                  {colors.map((c: RGBA, idx: number) => (
                    <button
                      key={idx}
                      onClick={() => onSelectColor(c)}
                      style={{ backgroundColor: rgbToHex(c) }}
                      className="flex-1 hover:scale-105 transition-all"
                      title={rgbToHex(c)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Palette Builder tab */}
      {activeSubTab === "custom" && (
        <div className="space-y-6">
          {/* Swatches block */}
          <div className="grid grid-cols-5 gap-3">
            {customPalette.map((item, idx) => (
              <div
                key={idx}
                className="border border-border rounded-2xl overflow-hidden bg-card flex flex-col shadow-sm relative group"
              >
                {/* Visual block */}
                <button
                  onClick={() => onSelectColor(item.rgba)}
                  style={{ backgroundColor: item.hex }}
                  className="w-full h-24 relative overflow-hidden flex items-end justify-center pb-2"
                >
                  <span className="opacity-0 group-hover:opacity-100 bg-black/50 text-white text-[9px] px-1.5 py-0.5 rounded font-bold transition-all">
                    Load
                  </span>
                </button>
                {/* Hex code & lock state */}
                <div className="p-2 flex flex-col items-center justify-between gap-1 border-t border-border">
                  <span
                    onClick={() => handleCopyHex(item.hex, idx)}
                    className="text-[10px] font-mono font-bold text-foreground cursor-pointer hover:underline"
                  >
                    {copiedIndex === idx ? "Copied!" : item.hex}
                  </span>
                  <button
                    onClick={() => handleToggleLock(idx)}
                    className={`p-1.5 rounded-lg border transition-all ${
                      item.locked
                        ? "bg-red-50 border-red-100 text-red-500 hover:bg-red-100"
                        : "border-border hover:bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {item.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleRegenerateUnlocked}
              className="flex-1 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground flex items-center justify-center gap-1.5 text-xs font-bold transition-all"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Regenerate Unlocked</span>
            </button>

            <button
              onClick={handleShuffle}
              className="flex-1 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground flex items-center justify-center gap-1.5 text-xs font-bold transition-all"
            >
              <Shuffle className="h-4 w-4" />
              <span>Shuffle</span>
            </button>

            <button
              onClick={handleSavePalette}
              className="py-2.5 px-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary/95 flex items-center justify-center gap-1.5 text-xs font-bold transition-all shadow-md"
            >
              <Heart className="h-4 w-4 fill-primary-foreground" />
              <span>Save Palette</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
