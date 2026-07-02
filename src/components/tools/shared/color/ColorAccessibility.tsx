// src/components/tools/shared/color/ColorAccessibility.tsx

import React, { useState } from "react";
import { Check, X, ShieldAlert, Sparkles, Split } from "lucide-react";
import { ColorState } from "@/lib/color/engine";
import { checkAccessibility, getAccessibilitySuggestions } from "@/lib/color/contrast";
import { simulateColorBlindness, getAccessibilityScore, BlindnessType } from "@/lib/color/simulation";
import { RGBA, rgbToHex } from "@/lib/color/converters";

interface ColorAccessibilityProps {
  colorState: ColorState;
  onSelectColor: (rgba: RGBA) => void;
  // If we are in "contrast-checker" tool, allow picking a background color
  bgColor?: RGBA;
  onSelectBgColor?: (rgba: RGBA) => void;
}

export function ColorAccessibility({
  colorState,
  onSelectColor,
  bgColor = { r: 255, g: 255, b: 255, a: 1 },
  onSelectBgColor
}: ColorAccessibilityProps) {
  const [activeTab, setActiveTab] = useState<"contrast" | "blindness">("contrast");
  const [selectedBlindnessType, setSelectedBlindnessType] = useState<BlindnessType>("deuteranopia");

  // Calculate contrast checker stats
  const fg = colorState.rgba;
  const bg = bgColor;
  const fgHex = rgbToHex(fg);
  const bgHex = rgbToHex(bg);

  const acc = checkAccessibility(fg, bg);
  const suggestions = getAccessibilitySuggestions(fg, bg);

  // Blindness swatches
  const blindnessTypes: Array<{ name: string; type: BlindnessType; desc: string }> = [
    { name: "Original", type: "original", desc: "Standard vision" },
    { name: "Protanopia", type: "protanopia", desc: "Red-blind (1% of males)" },
    { name: "Deuteranopia", type: "deuteranopia", desc: "Green-blind (1% of males)" },
    { name: "Tritanopia", type: "tritanopia", desc: "Blue-blind (<1% of males)" },
    { name: "Achromatopsia", type: "achromatopsia", desc: "Total color-blindness" }
  ];

  return (
    <div className="space-y-6">
      {/* Sub tabs */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab("contrast")}
          className={`pb-3 text-xs font-bold border-b-2 px-4 transition-all ${
            activeTab === "contrast"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Contrast Checker
        </button>
        <button
          onClick={() => setActiveTab("blindness")}
          className={`pb-3 text-xs font-bold border-b-2 px-4 transition-all ${
            activeTab === "blindness"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Color Blindness Simulator
        </button>
      </div>

      {/* Contrast Checker View */}
      {activeTab === "contrast" && (
        <div className="space-y-6">
          <div className="flex flex-col gap-4">
            {/* Big Contrast Ratio Card */}
            <div className="border border-border rounded-2xl p-5 bg-card flex flex-col justify-between items-center text-center shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Contrast Ratio</span>
              <span className="text-[48px] font-black text-foreground my-2">{acc.contrastRatio}:1</span>
              
              <div className="w-full space-y-1.5 pt-2 border-t border-border/50">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Normal Text (AA)</span>
                  {acc.normalTextAA ? (
                    <span className="flex items-center gap-0.5 text-emerald-500 font-bold"><Check className="h-3.5 w-3.5" /> Pass</span>
                  ) : (
                    <span className="flex items-center gap-0.5 text-red-500 font-bold"><X className="h-3.5 w-3.5" /> Fail</span>
                  )}
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Normal Text (AAA)</span>
                  {acc.normalTextAAA ? (
                    <span className="flex items-center gap-0.5 text-emerald-500 font-bold"><Check className="h-3.5 w-3.5" /> Pass</span>
                  ) : (
                    <span className="flex items-center gap-0.5 text-red-500 font-bold"><X className="h-3.5 w-3.5" /> Fail</span>
                  )}
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Large Text (AA)</span>
                  {acc.largeTextAA ? (
                    <span className="flex items-center gap-0.5 text-emerald-500 font-bold"><Check className="h-3.5 w-3.5" /> Pass</span>
                  ) : (
                    <span className="flex items-center gap-0.5 text-red-500 font-bold"><X className="h-3.5 w-3.5" /> Fail</span>
                  )}
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Large Text (AAA)</span>
                  {acc.largeTextAAA ? (
                    <span className="flex items-center gap-0.5 text-emerald-500 font-bold"><Check className="h-3.5 w-3.5" /> Pass</span>
                  ) : (
                    <span className="flex items-center gap-0.5 text-red-500 font-bold"><X className="h-3.5 w-3.5" /> Fail</span>
                  )}
                </div>
              </div>
            </div>

            {/* Live previews block */}
            <div className="border border-border rounded-2xl p-5 bg-card space-y-4 shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Visual Preview Swatches</span>
              
              <div
                className="p-5 rounded-xl border border-border/50 space-y-3 shadow-inner"
                style={{ backgroundColor: bgHex, color: fgHex }}
              >
                <h3 className="text-lg font-black tracking-tight leading-none">Sample Heading (Bold)</h3>
                <p className="text-xs leading-relaxed">
                  This is a sample paragraph illustrating how text contrasts against the background color. Make sure contrast is sufficient for reading.
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold border"
                    style={{ borderColor: fgHex, backgroundColor: fgHex, color: bgHex }}
                  >
                    Solid Button
                  </button>
                  <button
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold border"
                    style={{ borderColor: fgHex, backgroundColor: "transparent", color: fgHex }}
                  >
                    Outline Button
                  </button>
                </div>
              </div>

              {/* Background Picker if custom checker */}
              {onSelectBgColor && (
                <div className="flex items-center gap-3 border-t border-border/40 pt-3">
                  <span className="text-xs font-bold text-muted-foreground">Background Color:</span>
                  <input
                    type="color"
                    value={bgHex}
                    onChange={(e) => {
                      const hexVal = e.target.value;
                      const r = parseInt(hexVal.substring(1, 3), 16) || 0;
                      const g = parseInt(hexVal.substring(3, 5), 16) || 0;
                      const b = parseInt(hexVal.substring(5, 7), 16) || 0;
                      onSelectBgColor({ r, g, b, a: 1 });
                    }}
                    className="h-8 w-8 rounded-lg cursor-pointer border border-border"
                  />
                  <span className="text-xs font-mono font-bold text-foreground">{bgHex}</span>
                </div>
              )}
            </div>
          </div>

          {/* Contrast Suggestions */}
          {(suggestions.aaNormal || suggestions.aaaNormal) && (
            <div className="border border-border rounded-2xl p-5 bg-card/30 space-y-3">
              <h5 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="h-4.5 w-4.5 text-primary" />
                <span>Accessibility Suggestions</span>
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {suggestions.aaNormal && (
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-card">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Passes AA Normal</span>
                      <p className="text-xs font-mono font-bold text-foreground">{rgbToHex(suggestions.aaNormal)}</p>
                    </div>
                    <button
                      onClick={() => onSelectColor(suggestions.aaNormal!)}
                      className="px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-primary text-xs font-bold hover:bg-primary/20 transition-all"
                    >
                      Apply
                    </button>
                  </div>
                )}
                {suggestions.aaaNormal && (
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-card">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Passes AAA Normal</span>
                      <p className="text-xs font-mono font-bold text-foreground">{rgbToHex(suggestions.aaaNormal)}</p>
                    </div>
                    <button
                      onClick={() => onSelectColor(suggestions.aaaNormal!)}
                      className="px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-primary text-xs font-bold hover:bg-primary/20 transition-all"
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Color Blindness Simulator View */}
      {activeTab === "blindness" && (
        <div className="space-y-6">
          {/* Swatches List */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            {blindnessTypes.map((item) => {
              const simulated = simulateColorBlindness(colorState.rgba, item.type);
              const simHex = rgbToHex(simulated);
              const score = getAccessibilityScore(colorState.rgba, simulated);

              return (
                <div
                  key={item.type}
                  className="border border-border/80 rounded-2xl overflow-hidden bg-card flex flex-col shadow-xs"
                >
                  <div
                    className="w-full h-20"
                    style={{ backgroundColor: simHex }}
                  />
                  <div className="p-3 space-y-1">
                    <span className="text-xs font-bold text-foreground">{item.name}</span>
                    <p className="text-[9px] text-muted-foreground leading-tight truncate">{item.desc}</p>
                    <div className="flex justify-between items-center text-[10px] border-t border-border/30 pt-1.5 mt-1.5">
                      <span className="font-mono font-bold text-foreground">{simHex}</span>
                      <span className="font-bold text-primary">{score}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Split Screen Simulator Area */}
          <div className="border border-border rounded-2xl p-5 bg-card/20 space-y-4">
            <div className="flex justify-between items-center">
              <h5 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Split className="h-4.5 w-4.5 text-primary" />
                <span>Split Screen Comparator</span>
              </h5>
              <div className="flex gap-1 bg-muted/40 p-1 rounded-lg border border-border/50">
                {(["protanopia", "deuteranopia", "tritanopia", "achromatopsia"] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedBlindnessType(type)}
                    className={`px-2.5 py-1 text-[10px] font-bold capitalize rounded-md transition-all ${
                      selectedBlindnessType === type
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {type.substring(0, 4)}
                  </button>
                ))}
              </div>
            </div>

            {/* Split swatches layout */}
            <div className="grid grid-cols-2 h-32 rounded-xl overflow-hidden border border-border">
              {/* Left side: Original */}
              <div
                className="h-full flex flex-col justify-end p-3 relative"
                style={{ backgroundColor: fgHex }}
              >
                <span className="bg-black/40 text-white text-[9px] px-1.5 py-0.5 rounded font-bold self-start">
                  Original
                </span>
              </div>
              {/* Right side: Simulated */}
              <div
                className="h-full flex flex-col justify-end p-3 relative"
                style={{ backgroundColor: rgbToHex(simulateColorBlindness(colorState.rgba, selectedBlindnessType)) }}
              >
                <span className="bg-black/40 text-white text-[9px] px-1.5 py-0.5 rounded font-bold self-start capitalize">
                  {selectedBlindnessType}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export { simulateColorBlindness };
