// src/components/tools/shared/color/ColorGradient.tsx

import React, { useState } from "react";
import { Copy, Plus, Trash2, ArrowLeftRight, Sparkles, Heart } from "lucide-react";
import { RGBA, rgbToHex } from "@/lib/color/converters";
import { addFavoriteGradient } from "@/lib/color/favorites";
import { copyToClipboard } from "@/lib/color/clipboard";
import { downloadFile } from "@/lib/color/download";

interface GradientStop {
  id: string;
  color: RGBA;
  position: number;
}

interface ColorGradientProps {
  colorState: ColorState;
  onSelectColor: (rgba: RGBA) => void;
  triggerFavoritesRefresh?: () => void;
}

import { ColorState } from "@/lib/color/engine";

export function ColorGradient({
  colorState,
  onSelectColor,
  triggerFavoritesRefresh
}: ColorGradientProps) {
  const [type, setType] = useState<"linear" | "radial" | "conic">("linear");
  const [angle, setAngle] = useState(135);
  const [stops, setStops] = useState<GradientStop[]>([
    { id: "1", color: { r: 99, g: 102, b: 241, a: 1 }, position: 0 },
    { id: "2", color: { r: 236, g: 72, b: 153, a: 1 }, position: 100 }
  ]);
  const [activeStopId, setActiveStopId] = useState("1");

  // Sync active stop color with workspace color
  React.useEffect(() => {
    setStops(prev =>
      prev.map(s => (s.id === activeStopId ? { ...s, color: colorState.rgba } : s))
    );
  }, [colorState.rgba, activeStopId]);

  // Compute CSS Gradient
  const getGradientCss = () => {
    const sorted = [...stops].sort((a, b) => a.position - b.position);
    const stopsStr = sorted
      .map(s => `${rgbToHex(s.color)} ${s.position}%`)
      .join(", ");
    
    if (type === "linear") {
      return `linear-gradient(${angle}deg, ${stopsStr})`;
    } else if (type === "radial") {
      return `radial-gradient(circle, ${stopsStr})`;
    } else {
      return `conic-gradient(from ${angle}deg, ${stopsStr})`;
    }
  };

  const handleCopyCss = () => {
    copyToClipboard(`background: ${getGradientCss()};`, "Gradient CSS");
  };

  const handleSaveGradient = () => {
    addFavoriteGradient(type, angle, stops.map(s => ({ color: s.color, position: s.position })), `Gradient ${new Date().toLocaleDateString()}`);
    if (triggerFavoritesRefresh) {
      triggerFavoritesRefresh();
    }
  };

  // Add stop
  const handleAddStop = () => {
    const id = `stop-${Math.random().toString(36).substring(2, 9)}`;
    const position = Math.round(
      stops.reduce((acc, s) => acc + s.position, 0) / stops.length
    );
    const newStop = {
      id,
      color: { ...colorState.rgba },
      position
    };
    setStops(prev => [...prev, newStop].sort((a, b) => a.position - b.position));
    setActiveStopId(id);
  };

  // Remove stop
  const handleRemoveStop = (id: string) => {
    if (stops.length <= 2) return;
    setStops(prev => prev.filter(s => s.id !== id));
    if (activeStopId === id) {
      const remaining = stops.filter(s => s.id !== id);
      setActiveStopId(remaining[0].id);
    }
  };

  // Reverse stops positions
  const handleReverse = () => {
    setStops(prev =>
      prev.map(s => ({ ...s, position: 100 - s.position })).sort((a, b) => a.position - b.position)
    );
  };

  // Randomize gradient
  const handleRandom = () => {
    const newStops = stops.map(s => ({
      ...s,
      color: {
        r: Math.floor(Math.random() * 256),
        g: Math.floor(Math.random() * 256),
        b: Math.floor(Math.random() * 256),
        a: 1
      }
    }));
    setStops(newStops);
    // Sync current color state
    const active = newStops.find(s => s.id === activeStopId);
    if (active) onSelectColor(active.color);
  };

  // SVG gradient export
  const handleExportSvg = () => {
    const sorted = [...stops].sort((a, b) => a.position - b.position);
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400">\n  <defs>\n`;
    
    if (type === "linear") {
      const angleRad = (angle * Math.PI) / 180;
      const x1 = Math.round(50 - Math.cos(angleRad) * 50);
      const y1 = Math.round(50 + Math.sin(angleRad) * 50);
      const x2 = Math.round(50 + Math.cos(angleRad) * 50);
      const y2 = Math.round(50 - Math.sin(angleRad) * 50);

      svg += `    <linearGradient id="gradient" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">\n`;
    } else {
      svg += `    <radialGradient id="gradient" cx="50%" cy="50%" r="50%">\n`;
    }

    sorted.forEach(s => {
      svg += `      <stop offset="${s.position}%" stop-color="${rgbToHex(s.color)}" stop-opacity="${s.color.a}" />\n`;
    });

    svg += `    </${type === "linear" ? "linearGradient" : "radialGradient"}>\n  </defs>\n`;
    svg += `  <rect width="100%" height="100%" fill="url(#gradient)" />\n</svg>`;
    
    downloadFile(svg, "gradient.svg", "image/svg+xml");
  };

  return (
    <div className="space-y-6">
      {/* Large Gradient Swatch Preview */}
      <div
        className="w-full h-36 rounded-2xl border border-border shadow-inner relative flex items-end justify-between p-4 group overflow-hidden"
        style={{
          background: getGradientCss()
        }}
      >
        <span className="px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold bg-black/40 backdrop-blur-md text-white border border-white/10 shadow-xs capitalize">
          {type} gradient
        </span>
        <button
          onClick={handleCopyCss}
          className="p-2 rounded-lg bg-black/40 backdrop-blur-md hover:bg-black/60 text-white border border-white/10 shadow-xs transition-all flex items-center gap-1 text-xs font-bold"
        >
          <Copy className="h-4 w-4" />
          <span>Copy CSS</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Controls Column */}
        <div className="space-y-4">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Gradient Settings</span>
          
          {/* Gradient type selector */}
          <div className="flex gap-1.5 bg-muted/40 p-1 rounded-xl border border-border/50">
            {(["linear", "radial", "conic"] as const).map(t => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`flex-1 py-2 text-xs font-bold rounded-lg capitalize transition-all ${
                  type === t
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Angle Slider (only linear/conic) */}
          {type !== "radial" && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-muted-foreground">
                <span>Angle</span>
                <span>{angle}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="360"
                value={angle}
                onChange={e => setAngle(parseInt(e.target.value))}
                className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer focus:outline-none"
              />
            </div>
          )}

          {/* Action Row */}
          <div className="flex gap-2">
            <button
              onClick={handleReverse}
              className="flex-1 py-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground flex items-center justify-center gap-1 text-xs font-bold transition-all"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Reverse</span>
            </button>
            <button
              onClick={handleRandom}
              className="flex-1 py-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground flex items-center justify-center gap-1 text-xs font-bold transition-all"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Random</span>
            </button>
            <button
              onClick={handleExportSvg}
              className="py-2 px-3 rounded-xl border border-border bg-card hover:bg-muted text-foreground flex items-center justify-center gap-1 text-xs font-bold transition-all"
            >
              <span>SVG</span>
            </button>
            <button
              onClick={handleSaveGradient}
              className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground flex items-center justify-center transition-all"
              title="Add to Favorites"
            >
              <Heart className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Stops Editor Column */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Stops Editor</span>
            <button
              onClick={handleAddStop}
              className="text-primary hover:underline text-xs font-bold flex items-center gap-0.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Stop</span>
            </button>
          </div>

          <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
            {stops.map((stop, idx) => (
              <div
                key={stop.id}
                onClick={() => {
                  setActiveStopId(stop.id);
                  onSelectColor(stop.color);
                }}
                className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                  activeStopId === stop.id
                    ? "border-primary bg-primary/5"
                    : "border-border/50 bg-muted/10 hover:border-border"
                }`}
              >
                {/* Color block */}
                <div
                  className="h-6 w-6 rounded-md border border-border shrink-0 shadow-inner"
                  style={{ backgroundColor: rgbToHex(stop.color) }}
                />
                
                {/* Position slider */}
                <div className="flex-1 flex items-center gap-2">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={stop.position}
                    onClick={e => e.stopPropagation()} // Avoid setting active stop by clicking slider track
                    onChange={e => {
                      const pos = parseInt(e.target.value);
                      setStops(prev =>
                        prev
                          .map(s => (s.id === stop.id ? { ...s, position: pos } : s))
                          .sort((a, b) => a.position - b.position)
                      );
                    }}
                    className="w-full h-1.5 bg-muted rounded appearance-none cursor-pointer focus:outline-none"
                  />
                  <span className="text-xs font-mono font-bold text-foreground w-8 text-right">
                    {stop.position}%
                  </span>
                </div>

                {/* Remove button */}
                {stops.length > 2 && (
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      handleRemoveStop(stop.id);
                    }}
                    className="text-muted-foreground hover:text-red-500 transition-all p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
export type { GradientStop };
