// src/components/tools/shared/color/ColorResult.tsx

import React, { useState } from "react";
import { Copy, Check } from "lucide-react";
import { ColorState } from "@/lib/color/engine";
import { formatHex, formatRgb, formatHsl, formatHsv, formatCmyk, formatXyz, formatLab, formatLch, formatOklab, formatOklch } from "@/lib/color/formatter";
import { copyToClipboard } from "@/lib/color/clipboard";

interface ColorResultProps {
  colorState: ColorState;
}

export function ColorResult({ colorState }: ColorResultProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const formats = [
    { label: "HEX", value: formatHex(colorState.rgba), key: "hex" },
    { label: "RGB", value: formatRgb(colorState.rgba), key: "rgb" },
    { label: "HSL", value: formatHsl(colorState.hsl), key: "hsl" },
    { label: "HSV", value: formatHsv(colorState.hsv), key: "hsv" },
    { label: "CMYK", value: formatCmyk(colorState.cmyk), key: "cmyk" },
    { label: "XYZ", value: formatXyz(colorState.xyz), key: "xyz" },
    { label: "LAB", value: formatLab(colorState.lab), key: "lab" },
    { label: "LCH", value: formatLch(colorState.lch), key: "lch" },
    { label: "OKLAB", value: formatOklab(colorState.oklab), key: "oklab" },
    { label: "OKLCH", value: formatOklch(colorState.oklch), key: "oklch" }
  ];

  const handleCopy = async (text: string, key: string) => {
    const success = await copyToClipboard(text, `${key.toUpperCase()} code`);
    if (success) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  return (
    <div className="border border-border rounded-3xl p-5 bg-card/50 space-y-4 shadow-sm relative overflow-hidden">
      <div className="flex justify-between items-center pb-2 border-b border-border/50">
        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Converted Formats</h4>
      </div>

      <div className="space-y-2.5">
        {formats.map(({ label, value, key }) => (
          <div
            key={key}
            className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-border/50 bg-muted/20 hover:border-border hover:bg-muted/40 transition-all group"
          >
            <div className="space-y-0.5 min-w-0">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{label}</p>
              <p className="text-xs font-mono font-bold text-foreground truncate select-all">{value}</p>
            </div>
            
            <button
              onClick={() => handleCopy(value, key)}
              className="p-2 rounded-lg bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all shrink-0 flex items-center justify-center shadow-xs opacity-80 group-hover:opacity-100"
              title={`Copy ${label}`}
            >
              {copiedKey === key ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
