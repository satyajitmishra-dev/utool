// src/components/tools/shared/color/ColorInspector.tsx

import React from "react";
import { Info, Copy } from "lucide-react";
import { ColorState } from "@/lib/color/engine";
import { CSS_NAMED_COLORS } from "@/lib/color/validators";
import { RGBA, rgbToHex } from "@/lib/color/converters";
import { copyToClipboard } from "@/lib/color/clipboard";

interface ColorInspectorProps {
  colorState: ColorState;
}

export function ColorInspector({ colorState }: ColorInspectorProps) {
  const hex = rgbToHex(colorState.rgba);

  // Compute nearest CSS Named Color
  const findNearestCssName = (color: RGBA): { name: string; hex: string; distance: number } => {
    let minDistance = Infinity;
    let nearestName = "black";
    let nearestHex = "#000000";

    Object.entries(CSS_NAMED_COLORS).forEach(([name, hexVal]) => {
      // Parse hexVal
      let cleaned = hexVal.replace("#", "");
      if (cleaned.length === 3) {
        cleaned = cleaned[0] + cleaned[0] + cleaned[1] + cleaned[1] + cleaned[2] + cleaned[2];
      }
      const r = parseInt(cleaned.substring(0, 2), 16) || 0;
      const g = parseInt(cleaned.substring(2, 4), 16) || 0;
      const b = parseInt(cleaned.substring(4, 6), 16) || 0;

      const distance = Math.sqrt(
        Math.pow(color.r - r, 2) +
        Math.pow(color.g - g, 2) +
        Math.pow(color.b - b, 2)
      );

      if (distance < minDistance) {
        minDistance = distance;
        nearestName = name;
        nearestHex = hexVal;
      }
    });

    return { name: nearestName, hex: nearestHex, distance: parseFloat(minDistance.toFixed(1)) };
  };

  const nearest = findNearestCssName(colorState.rgba);

  // Approximate nearest Tailwind base color
  const getTailwindApproximation = (hsl: { h: number; s: number; l: number }): string => {
    // Hue names mapping
    let name = "gray";
    const h = hsl.h;
    
    if (hsl.s < 10) name = "slate";
    else if (h >= 0 && h < 15) name = "red";
    else if (h >= 15 && h < 45) name = "orange";
    else if (h >= 45 && h < 75) name = "yellow";
    else if (h >= 75 && h < 165) name = "green";
    else if (h >= 165 && h < 195) name = "teal";
    else if (h >= 195 && h < 255) name = "blue";
    else if (h >= 255 && h < 285) name = "indigo";
    else if (h >= 285 && h < 325) name = "purple";
    else if (h >= 325 && h <= 360) name = "pink";

    // Estimate step weight based on HSL lightness (inverted: lower lightness -> higher step)
    const l = hsl.l;
    let step = 500;
    if (l >= 95) step = 50;
    else if (l >= 90) step = 100;
    else if (l >= 80) step = 200;
    else if (l >= 70) step = 300;
    else if (l >= 60) step = 400;
    else if (l >= 50) step = 500;
    else if (l >= 40) step = 600;
    else if (l >= 30) step = 700;
    else if (l >= 20) step = 800;
    else if (l >= 10) step = 900;
    else step = 950;

    return `${name}-${step}`;
  };

  const twName = getTailwindApproximation(colorState.hsl);

  return (
    <div className="border border-border rounded-3xl p-5 bg-card/40 space-y-4 shadow-sm relative">
      <div className="flex items-center gap-2 pb-2 border-b border-border/50">
        <Info className="h-4.5 w-4.5 text-primary" />
        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Color Inspector</h4>
      </div>

      <div className="space-y-3">
        {/* Nearest Named CSS Color */}
        <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/50 bg-muted/10">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Nearest Named Color</span>
            <p className="text-xs font-bold text-foreground capitalize">
              {nearest.name} <span className="text-muted-foreground font-medium text-[10px]">({nearest.hex})</span>
            </p>
          </div>
          <div
            className="h-6 w-6 rounded-md border border-border/80 shadow-xs"
            style={{ backgroundColor: nearest.hex }}
            title={nearest.name}
          />
        </div>

        {/* Tailwind Color Approximation */}
        <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/50 bg-muted/10">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Tailwind Approximate Name</span>
            <p className="text-xs font-mono font-bold text-foreground">bg-{twName}</p>
          </div>
          <button
            onClick={() => copyToClipboard(`bg-${twName}`, "Tailwind class")}
            className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
            title="Copy Tailwind class"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* CSS Custom Variable */}
        <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/50 bg-muted/10">
          <div className="space-y-0.5 min-w-0 flex-1 pr-2">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">CSS Variable snippet</span>
            <p className="text-xs font-mono font-bold text-foreground truncate">--color-primary: {hex};</p>
          </div>
          <button
            onClick={() => copyToClipboard(`--color-primary: ${hex};`, "CSS Variable")}
            className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all shrink-0"
            title="Copy CSS Variable"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
