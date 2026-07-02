// src/components/tools/shared/color/ColorInput.tsx

import React, { useState, useEffect } from "react";
import { ColorState } from "@/lib/color/engine";
import { formatHex, formatRgb, formatHsl, formatCmyk } from "@/lib/color/formatter";
import { ColorError } from "./ColorError";

interface ColorInputProps {
  colorState: ColorState;
  onChange: (parsedState: ColorState) => void;
  onTextError: (err?: string) => void;
  textError?: string;
  primarySpace?: "hex" | "rgb" | "hsl" | "cmyk" | "lab" | "oklch";
}

export function ColorInput({
  colorState,
  onChange,
  onTextError,
  textError,
  primarySpace = "hex"
}: ColorInputProps) {
  const [textValue, setTextValue] = useState("");

  // Sync text value from active color state
  useEffect(() => {
    switch (primarySpace) {
      case "hex":
        setTextValue(formatHex(colorState.rgba));
        break;
      case "rgb":
        setTextValue(formatRgb(colorState.rgba));
        break;
      case "hsl":
        setTextValue(formatHsl(colorState.hsl));
        break;
      case "cmyk":
        setTextValue(formatCmyk(colorState.cmyk));
        break;
      default:
        setTextValue(formatHex(colorState.rgba));
        break;
    }
    onTextError(undefined);
  }, [colorState, primarySpace]);

  // Handle manual typing validation
  const handleTextChange = (val: string) => {
    setTextValue(val);
    
    // Import ColorEngine dynamically to parse
    import("@/lib/color/engine").then(({ ColorEngine }) => {
      const parsed = ColorEngine.parse(val);
      if (parsed) {
        onChange(parsed);
        onTextError(undefined);
      } else {
        onTextError(`Invalid ${primarySpace.toUpperCase()} format string. Please check.`);
      }
    });
  };

  // Slider adjustments
  const handleSliderChange = (channel: string, val: number) => {
    import("@/lib/color/engine").then(({ ColorEngine }) => {
      if (primarySpace === "rgb") {
        const rgb = { ...colorState.rgba, [channel]: val };
        onChange(ColorEngine.fromRgba(rgb));
      } else if (primarySpace === "hsl") {
        const hsl = { ...colorState.hsl, [channel]: val };
        onChange(ColorEngine.fromHsl(hsl));
      } else if (primarySpace === "cmyk") {
        const cmyk = { ...colorState.cmyk, [channel]: val };
        onChange(ColorEngine.fromCmyk(cmyk));
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Manual text input */}
      <div className="space-y-1">
        <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Enter color code ({primarySpace.toUpperCase()})
        </label>
        <div className="relative">
          <input
            type="text"
            value={textValue}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder={`e.g. ${
              primarySpace === "hex"
                ? "#6366F1"
                : primarySpace === "rgb"
                ? "rgb(99, 102, 241)"
                : primarySpace === "hsl"
                ? "hsl(240, 85%, 60%)"
                : "cmyk(59%, 58%, 0%, 5%)"
            }`}
            className="w-full bg-card/60 border border-border rounded-xl px-4 py-3 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all placeholder:text-muted-foreground/50 shadow-inner"
          />
        </div>
        <ColorError message={textError} />
      </div>

      {/* Sliders overlay depending on selected space */}
      {primarySpace === "rgb" && (
        <div className="space-y-3 pt-2">
          {["r", "g", "b"].map((channel) => {
            const val = colorState.rgba[channel as keyof typeof colorState.rgba];
            const max = 255;
            const labels = { r: "Red", g: "Green", b: "Blue" };
            return (
              <div key={channel} className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-muted-foreground">
                  <span>{labels[channel as keyof typeof labels]}</span>
                  <span>{val}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={max}
                  value={val}
                  onChange={(e) => handleSliderChange(channel, parseInt(e.target.value))}
                  className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      )}

      {primarySpace === "hsl" && (
        <div className="space-y-3 pt-2">
          {["h", "s", "l"].map((channel) => {
            const val = colorState.hsl[channel as keyof typeof colorState.hsl];
            const max = channel === "h" ? 360 : 100;
            const suffix = channel === "h" ? "°" : "%";
            const labels = { h: "Hue", s: "Saturation", l: "Lightness" };
            return (
              <div key={channel} className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-muted-foreground">
                  <span>{labels[channel as keyof typeof labels]}</span>
                  <span>{val}{suffix}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={max}
                  value={val}
                  onChange={(e) => handleSliderChange(channel, parseInt(e.target.value))}
                  className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      )}

      {primarySpace === "cmyk" && (
        <div className="space-y-3 pt-2">
          {["c", "m", "y", "k"].map((channel) => {
            const val = colorState.cmyk[channel as keyof typeof colorState.cmyk];
            const max = 100;
            const labels = { c: "Cyan", m: "Magenta", y: "Yellow", k: "Black (Key)" };
            return (
              <div key={channel} className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-muted-foreground">
                  <span>{labels[channel as keyof typeof labels]}</span>
                  <span>{val}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={max}
                  value={val}
                  onChange={(e) => handleSliderChange(channel, parseInt(e.target.value))}
                  className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
