// src/components/tools/shared/color/ColorExamples.tsx

import React, { useState } from "react";
import { Sun, Moon, CreditCard, Layout, Bell, CheckCircle } from "lucide-react";
import { ColorState } from "@/lib/color/engine";
import { rgbToHex } from "@/lib/color/converters";

interface ColorExamplesProps {
  colorState: ColorState;
}

export function ColorExamples({ colorState }: ColorExamplesProps) {
  const [themeMode, setThemeMode] = useState<"light" | "dark">("light");
  
  const hex = rgbToHex(colorState.rgba);
  const isLight = themeMode === "light";

  // Accent combinations
  const bgClass = isLight ? "bg-white text-slate-900 border-slate-100" : "bg-slate-950 text-slate-100 border-slate-900";
  const mutedBgClass = isLight ? "bg-slate-50" : "bg-slate-900/40";
  const borderClass = isLight ? "border-slate-100" : "border-slate-900";
  const labelClass = isLight ? "text-slate-500" : "text-slate-400";

  return (
    <div className="border border-border rounded-3xl p-5 bg-card/40 space-y-4 shadow-sm relative">
      <div className="flex flex-wrap justify-between items-center pb-2 border-b border-border/50 gap-2">
        <div className="flex items-center gap-2">
          <Layout className="h-4.5 w-4.5 text-primary" />
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Real UI Preview</h4>
        </div>
        
        {/* Light/Dark Toggle */}
        <div className="flex bg-muted/40 p-1 rounded-lg border border-border/50">
          <button
            onClick={() => setThemeMode("light")}
            className={`p-1.5 rounded-md transition-all ${
              isLight ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setThemeMode("dark")}
            className={`p-1.5 rounded-md transition-all ${
              !isLight ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Mockup Canvas */}
      <div className={`rounded-2xl border p-5 ${bgClass} ${borderClass} space-y-5 transition-all duration-300 shadow-inner`}>
        {/* Mockup Header */}
        <header className={`flex items-center justify-between pb-3 border-b ${borderClass}`}>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-lg flex items-center justify-center text-white font-black text-xs shadow-md" style={{ backgroundColor: hex }}>
              U
            </div>
            <span className="text-xs font-extrabold tracking-tight">Console</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: hex }} />
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: hex }}>Online</span>
          </div>
        </header>

        {/* Dashboard Grid Mockup */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          {/* Card 1: Dynamic Balance Widget */}
          <div className={`border rounded-xl p-3.5 space-y-2 ${mutedBgClass} ${borderClass}`}>
            <span className={`text-[9px] font-bold uppercase tracking-wider ${labelClass}`}>Available Balance</span>
            <h5 className="text-lg font-black leading-none">$12,450.00</h5>
            <div className="flex items-center gap-1 text-[10px]">
              <span className="font-bold" style={{ color: hex }}>+4.2%</span>
              <span className={labelClass}>this month</span>
            </div>
          </div>

          {/* Card 2: Interactive Buttons & Input Widget */}
          <div className={`border rounded-xl p-3.5 space-y-2.5 ${mutedBgClass} ${borderClass} sm:col-span-2`}>
            <span className={`text-[9px] font-bold uppercase tracking-wider ${labelClass}`}>Quick Action Control</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                className="px-3 py-1.5 rounded-lg text-[10px] font-black text-white shadow-sm transition-all"
                style={{ backgroundColor: hex }}
              >
                Primary Button
              </button>
              <button
                className="px-3 py-1.5 rounded-lg text-[10px] font-black border transition-all"
                style={{ borderColor: hex, color: hex, backgroundColor: "transparent" }}
              >
                Outline Button
              </button>
              <span
                className="px-2 py-0.5 rounded text-[8px] font-bold"
                style={{ backgroundColor: `${hex}15`, color: hex }}
              >
                Active Badge
              </span>
            </div>
          </div>
        </div>

        {/* Form elements preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <span className={`text-[9px] font-bold uppercase tracking-wider ${labelClass}`}>Form Input focus simulation</span>
            <input
              type="text"
              readOnly
              value="Input focused state..."
              className="w-full bg-transparent border rounded-lg px-3 py-1.5 text-xs focus:outline-none transition-all"
              style={{ borderColor: hex, boxShadow: `0 0 0 2px ${hex}15` }}
            />
          </div>

          {/* Mini SVG Chart Widget */}
          <div className={`border rounded-xl p-3 space-y-2 ${mutedBgClass} ${borderClass}`}>
            <div className="flex justify-between items-center">
              <span className={`text-[9px] font-bold uppercase tracking-wider ${labelClass}`}>Traffic Stats</span>
              <span className="text-[10px] font-bold" style={{ color: hex }}>8.4k visits</span>
            </div>
            <div className="h-10 w-full">
              <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
                {/* Gradient Fill under path */}
                <defs>
                  <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={hex} stopOpacity="0.3" />
                    <stop offset="100%" stopColor={hex} stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,35 Q15,20 30,28 T60,10 T100,5 L100,40 L0,40 Z"
                  fill="url(#chartGrad)"
                />
                <path
                  d="M0,35 Q15,20 30,28 T60,10 T100,5"
                  fill="none"
                  stroke={hex}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
