// src/components/tools/shared/color/ColorConverter.tsx

import React, { useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import { ColorState } from "@/lib/color/engine";
import { ColorInput } from "./ColorInput";

interface ColorConverterProps {
  colorState: ColorState;
  onChange: (state: ColorState) => void;
  slug: string;
  onSwapTool?: (newSlug: string) => void;
}

export function ColorConverter({
  colorState,
  onChange,
  slug,
  onSwapTool
}: ColorConverterProps) {
  const [sourceError, setSourceError] = useState<string | undefined>(undefined);
  const [targetError, setTargetError] = useState<string | undefined>(undefined);

  // Determine source and target spaces from slug
  let sourceSpace: "hex" | "rgb" | "hsl" | "cmyk" = "hex";
  let targetSpace: "hex" | "rgb" | "hsl" | "cmyk" = "rgb";
  let inverseSlug = "rgb-to-hex";

  if (slug === "hex-to-rgb") {
    sourceSpace = "hex";
    targetSpace = "rgb";
    inverseSlug = "rgb-to-hex";
  } else if (slug === "rgb-to-hex") {
    sourceSpace = "rgb";
    targetSpace = "hex";
    inverseSlug = "hex-to-rgb";
  } else if (slug === "hex-to-hsl") {
    sourceSpace = "hex";
    targetSpace = "hsl";
    inverseSlug = "hsl-to-hex";
  } else if (slug === "hsl-to-hex") {
    sourceSpace = "hsl";
    targetSpace = "hex";
    inverseSlug = "hex-to-hsl";
  } else if (slug === "cmyk-to-rgb") {
    sourceSpace = "cmyk";
    targetSpace = "rgb";
    inverseSlug = "rgb-to-cmyk";
  } else if (slug === "rgb-to-cmyk") {
    sourceSpace = "rgb";
    targetSpace = "cmyk";
    inverseSlug = "cmyk-to-rgb";
  }

  const handleSwap = () => {
    if (onSwapTool) {
      onSwapTool(inverseSlug);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-11 items-center gap-6">
        {/* Source Color Panel */}
        <div className="md:col-span-5 border border-border/80 rounded-2xl p-5 bg-card/40 space-y-3">
          <div className="flex justify-between items-center pb-1">
            <span className="text-[10px] font-bold text-primary uppercase tracking-wider">Source space</span>
          </div>
          <ColorInput
            colorState={colorState}
            onChange={onChange}
            onTextError={setSourceError}
            textError={sourceError}
            primarySpace={sourceSpace}
          />
        </div>

        {/* Swap Direction Divider */}
        <div className="md:col-span-1 flex justify-center">
          <button
            onClick={handleSwap}
            title="Swap Conversion Direction"
            className="p-3.5 rounded-full border border-border bg-card hover:bg-muted text-primary hover:scale-115 transition-all shadow-md active:scale-95"
          >
            <ArrowRightLeft className="h-4.5 w-4.5 md:rotate-90" />
          </button>
        </div>

        {/* Target Color Panel */}
        <div className="md:col-span-5 border border-border/80 rounded-2xl p-5 bg-card/40 space-y-3">
          <div className="flex justify-between items-center pb-1">
            <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">Target space</span>
          </div>
          <ColorInput
            colorState={colorState}
            onChange={onChange}
            onTextError={setTargetError}
            textError={targetError}
            primarySpace={targetSpace}
          />
        </div>
      </div>
    </div>
  );
}
