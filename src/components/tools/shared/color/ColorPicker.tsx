// src/components/tools/shared/color/ColorPicker.tsx

import React, { useRef, useEffect, useState } from "react";
import { Pipette, Heart, HeartOff } from "lucide-react";
import { RGBA, HSL, rgbToHsl, hslToRgb, rgbToHex } from "@/lib/color/converters";
import { isFavoriteColor, addFavoriteColor, removeFavoriteColor } from "@/lib/color/favorites";

interface ColorPickerProps {
  color: RGBA;
  onChange: (color: RGBA) => void;
  recentColors?: RGBA[];
  onSelectRecent?: (color: RGBA) => void;
  triggerFavoritesRefresh?: () => void;
}

export function ColorPicker({
  color,
  onChange,
  recentColors = [],
  onSelectRecent,
  triggerFavoritesRefresh
}: ColorPickerProps) {
  const [hsl, setHsl] = useState<HSL>({ h: 0, s: 100, l: 50, a: 1 });
  const [isEyedropperSupported, setIsEyedropperSupported] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  const svBoxRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // Sync state from prop color
  useEffect(() => {
    const computedHsl = rgbToHsl(color);
    setHsl(computedHsl);
    setIsFavorite(isFavoriteColor(rgbToHex(color)));
  }, [color]);

  useEffect(() => {
    setIsEyedropperSupported(typeof window !== "undefined" && "EyeDropper" in window);
  }, []);

  const handleEyedropper = async () => {
    if (!isEyedropperSupported) return;
    try {
      const eyeDropper = new (window as any).EyeDropper();
      const result = await eyeDropper.open();
      if (result && result.sRGBHex) {
        // Hex to RGB conversion
        const hex = result.sRGBHex;
        const r = parseInt(hex.substring(1, 3), 16) || 0;
        const g = parseInt(hex.substring(3, 5), 16) || 0;
        const b = parseInt(hex.substring(5, 7), 16) || 0;
        onChange({ r, g, b, a: color.a });
      }
    } catch (err) {
      console.warn("Eyedropper failed or cancelled", err);
    }
  };

  const handleToggleFavorite = () => {
    const hex = rgbToHex(color);
    if (isFavorite) {
      removeFavoriteColor(hex);
      setIsFavorite(false);
    } else {
      addFavoriteColor(color);
      setIsFavorite(true);
    }
    if (triggerFavoritesRefresh) {
      triggerFavoritesRefresh();
    }
  };

  // SV Selector drag calculation
  const updateSvFromCoords = (clientX: number, clientY: number) => {
    if (!svBoxRef.current) return;
    const rect = svBoxRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));

    // X axis -> Saturation (0 to 100)
    const s = Math.round((x / rect.width) * 100);
    // Y axis -> Lightness (100 to 0)
    // To match standard HSV-like square but in HSL, we map:
    // Lightness is usually max (white) top-left, base top-right, black bottom
    // Let's use a simpler mapping: Lightness is (100 - Y%)
    const l = Math.round((1 - y / rect.height) * 100);

    const updatedHsl = { ...hsl, s, l };
    setHsl(updatedHsl);
    onChange(hslToRgb(updatedHsl));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    updateSvFromCoords(e.clientX, e.clientY);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging.current) return;
    updateSvFromCoords(e.clientX, e.clientY);
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    window.removeEventListener("mousemove", handleMouseMove);
    window.removeEventListener("mouseup", handleMouseUp);
  };

  // Touch support for mobile devices
  const handleTouchStart = (e: React.TouchEvent) => {
    isDragging.current = true;
    if (e.touches.length > 0) {
      updateSvFromCoords(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current) return;
    if (e.touches.length > 0) {
      updateSvFromCoords(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchEnd = () => {
    isDragging.current = false;
  };

  const handleHueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const h = parseInt(e.target.value);
    const updatedHsl = { ...hsl, h };
    setHsl(updatedHsl);
    onChange(hslToRgb(updatedHsl));
  };

  const handleAlphaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const a = parseFloat(e.target.value);
    const updatedHsl = { ...hsl, a };
    setHsl(updatedHsl);
    onChange(hslToRgb(updatedHsl));
  };

  return (
    <div className="space-y-4">
      {/* 2D Saturation / Lightness canvas selector */}
      <div
        ref={svBoxRef}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="w-full h-48 rounded-2xl relative overflow-hidden cursor-crosshair select-none border border-border"
        style={{
          backgroundColor: `hsl(${hsl.h}, 100%, 50%)`,
        }}
      >
        {/* Saturation gradient overlay (left white, right transparent) */}
        <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
        {/* Lightness/Value gradient overlay (top transparent, bottom black) */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
        
        {/* Slider Thumb marker */}
        <div
          className="absolute h-4 w-4 rounded-full border-2 border-white bg-transparent shadow-lg -translate-x-2 -translate-y-2 pointer-events-none"
          style={{
            left: `${hsl.s}%`,
            top: `${100 - hsl.l}%`
          }}
        />
      </div>

      <div className="flex gap-4 items-center">
        {/* Swatch Preview */}
        <div
          className="h-10 w-10 rounded-xl border border-border shadow-inner shrink-0 relative"
          style={{
            backgroundColor: rgbToHex(color)
          }}
        />

        {/* Sliders Container */}
        <div className="flex-1 space-y-2">
          {/* Hue Slider */}
          <div className="relative flex items-center">
            <input
              type="range"
              min="0"
              max="360"
              value={hsl.h}
              onChange={handleHueChange}
              className="w-full h-3 rounded-lg appearance-none cursor-pointer border border-border/40 focus:outline-none"
              style={{
                background: "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)"
              }}
            />
          </div>

          {/* Opacity Slider */}
          <div className="relative flex items-center">
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={color.a}
              onChange={handleAlphaChange}
              className="w-full h-3 rounded-lg appearance-none cursor-pointer border border-border/40 focus:outline-none"
              style={{
                backgroundImage: "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)",
                backgroundSize: "8px 8px",
                backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0px"
              }}
            />
            {/* Opacity cover */}
            <div
              className="absolute inset-0 rounded-lg pointer-events-none"
              style={{
                background: `linear-gradient(to right, transparent, ${rgbToHex({ ...color, a: 1 })})`
              }}
            />
          </div>
        </div>

        {/* Eyedropper & Favorite Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isEyedropperSupported && (
            <button
              onClick={handleEyedropper}
              title="Use Eyedropper"
              className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-all"
            >
              <Pipette className="h-4.5 w-4.5" />
            </button>
          )}

          <button
            onClick={handleToggleFavorite}
            title={isFavorite ? "Remove from Favorites" : "Add to Favorites"}
            className={`p-2.5 rounded-xl border transition-all ${
              isFavorite
                ? "bg-red-50 border-red-200 text-red-500 hover:bg-red-100"
                : "border-border bg-card hover:bg-muted text-foreground"
            }`}
          >
            <Heart className={`h-4.5 w-4.5 ${isFavorite ? "fill-red-500" : ""}`} />
          </button>
        </div>
      </div>

      {/* Recent Colors list */}
      {recentColors.length > 0 && onSelectRecent && (
        <div className="space-y-1.5 border-t border-border/40 pt-3">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Recent colors</p>
          <div className="flex flex-wrap gap-1.5">
            {recentColors.slice(0, 8).map((c, idx) => (
              <button
                key={idx}
                onClick={() => onSelectRecent(c)}
                title={rgbToHex(c)}
                className="h-6 w-6 rounded-md border border-border/50 shadow-xs hover:scale-105 transition-all"
                style={{ backgroundColor: rgbToHex(c) }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
