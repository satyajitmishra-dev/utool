// src/components/tools/shared/color/ColorWorkspace.tsx

"use client";

import React, { useState, useEffect, useRef } from "react";
import { getColorToolConfig } from "@/lib/color/registry";
import { ColorEngine, ColorState, getDefaultColorState } from "@/lib/color/engine";
import { UndoRedoStack, initStack, pushState, undoState, redoState, addRecentColor, addRecentPalette } from "@/lib/color/history";
import { rgbToHex, RGBA } from "@/lib/color/converters";
import { ToolWorkspaceLayout } from "@/components/layout/ToolWorkspaceLayout";
import { getAllTools } from "@/config/tool-registry";

// Import subcomponents
import { ColorToolbar } from "./ColorToolbar";
import { ColorSettings, ColorSettingsState } from "./ColorSettings";
import { ColorHistory } from "./ColorHistory";
import { ColorFavorites } from "./ColorFavorites";
import { ColorExport } from "./ColorExport";
import { ColorPicker } from "./ColorPicker";
import { ColorInput } from "./ColorInput";
import { ColorPreview } from "./ColorPreview";
import { ColorResult } from "./ColorResult";
import { ColorInspector } from "./ColorInspector";
import { ColorFormula } from "./ColorFormula";
import { ColorExamples } from "./ColorExamples";
import { ColorAccessibility } from "./ColorAccessibility";
import { ColorPalette } from "./ColorPalette";
import { ColorGradient, GradientStop } from "./ColorGradient";
import { generateBlendSteps } from "@/lib/color/blending";

interface ColorWorkspaceProps {
  activeTool: string;
}

export function ColorWorkspace({ activeTool }: ColorWorkspaceProps) {
  const config = getColorToolConfig(activeTool);
  const allTools = getAllTools();
  const fullToolMeta = allTools.find(t => t.slug === activeTool) || {
    slug: activeTool,
    name: config.name,
    description: config.description,
    iconTag: config.iconTag,
    category: "Color",
    status: "Live",
    seoMeta: { title: config.name, description: config.description, h1: config.name },
    benefits: [],
    howItWorks: [],
    faqs: config.faqs || []
  };

  // 1. Color State with Undo/Redo Stack
  const [stack, setStack] = useState<UndoRedoStack<ColorState>>(() =>
    initStack(getDefaultColorState())
  );
  
  const activeColorState = stack.present;

  // 2. Extra states for specific tools
  // Dual-color background color (for contrast checker)
  const [bgColor, setBgColor] = useState<RGBA>({ r: 255, g: 255, b: 255, a: 1 });
  
  // Blender colors list
  const [blendColors, setBlendColors] = useState<RGBA[]>([
    { r: 99, g: 102, b: 241, a: 1 },
    { r: 236, g: 72, b: 153, a: 1 }
  ]);
  const [blendStepsCount, setBlendStepsCount] = useState(5);
  const [blendMode, setBlendMode] = useState<any>("normal");

  // 3. UI Panel Toggles
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [settings, setSettings] = useState<ColorSettingsState>({
    precision: 4,
    strictGamut: false,
    themeMode: "system"
  });

  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [textError, setTextError] = useState<string | undefined>(undefined);
  const historyDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Update URL slug if tool is swapped (e.g. Hex to RGB swapped to RGB to Hex)
  const handleSwapTool = (newSlug: string) => {
    if (typeof window !== "undefined") {
      window.location.href = `/tools/${newSlug}`;
    }
  };

  // State update handlers (pushes to undo stack)
  const handleColorChange = (newState: ColorState) => {
    setStack(prev => pushState(prev, newState));
    
    // Debounce saving color to recents list
    if (historyDebounceRef.current) clearTimeout(historyDebounceRef.current);
    historyDebounceRef.current = setTimeout(() => {
      addRecentColor(newState.rgba);
      setRefreshTrigger(prev => prev + 1);
    }, 800);
  };

  const handleSelectRgba = (rgba: RGBA) => {
    handleColorChange(ColorEngine.fromRgba(rgba));
  };

  // Undo/Redo core controls
  const handleUndo = () => {
    setStack(prev => undoState(prev));
  };

  const handleRedo = () => {
    setStack(prev => redoState(prev));
  };

  const handleReset = () => {
    handleColorChange(getDefaultColorState());
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      const shareUrl = `${window.location.origin}${window.location.pathname}?color=${rgbToHex(activeColorState.rgba).replace("#", "")}`;
      import("@/lib/color/clipboard").then(({ copyToClipboard }) => {
        copyToClipboard(shareUrl, "Share Link");
      });
    }
  };

  // Initial color loading from URL query parameters (e.g. ?color=ff0000)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const colorParam = urlParams.get("color");
      if (colorParam) {
        const parsed = ColorEngine.parse(colorParam);
        if (parsed) {
          setStack(initStack(parsed));
        }
      }
    }
  }, []);

  return (
    <div className="w-full space-y-6 relative">
      {/* Settings popover */}
      <ColorSettings
        settings={settings}
        onChange={setSettings}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* History panel */}
      <ColorHistory
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelectColor={handleSelectRgba}
        onSelectPalette={(colors) => {
          handleSelectRgba(colors[0]);
          setIsHistoryOpen(false);
        }}
        triggerRefresh={refreshTrigger}
      />

      {/* Favorites panel */}
      <ColorFavorites
        isOpen={isFavoritesOpen}
        onClose={() => setIsFavoritesOpen(false)}
        onSelectColor={handleSelectRgba}
        onSelectPalette={(colors) => {
          handleSelectRgba(colors[0]);
          setIsFavoritesOpen(false);
        }}
        onSelectGradient={(grad) => {
          if (grad.stops && grad.stops.length > 0) {
            handleSelectRgba(grad.stops[0].color);
          }
          setIsFavoritesOpen(false);
        }}
        triggerRefresh={refreshTrigger}
      />

      {/* Export modal */}
      <ColorExport
        colorState={activeColorState}
        paletteColors={activeTool.includes("blender") ? blendColors : undefined}
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />

      {/* Toolbar */}
      <ColorToolbar
        canUndo={stack.past.length > 0}
        canRedo={stack.future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onReset={handleReset}
        onShare={handleShare}
        onToggleSettings={() => setIsSettingsOpen(!isSettingsOpen)}
        onToggleHistory={() => setIsHistoryOpen(!isHistoryOpen)}
        onToggleFavorites={() => setIsFavoritesOpen(!isFavoritesOpen)}
        onToggleExport={() => setIsExportOpen(true)}
        isHistoryOpen={isHistoryOpen}
        isFavoritesOpen={isFavoritesOpen}
        isSettingsOpen={isSettingsOpen}
      />

      <ToolWorkspaceLayout
        tool={fullToolMeta as any}
        allTools={allTools}
        rightSidebar={
          <div className="space-y-6 w-full">
            <ColorPreview
              color={activeColorState.rgba}
              onReset={handleReset}
            />
            <ColorInspector colorState={activeColorState} />
            <ColorResult colorState={activeColorState} />
            <ColorAccessibility
              colorState={activeColorState}
              onSelectColor={handleSelectRgba}
              bgColor={bgColor}
              onSelectBgColor={setBgColor}
            />
          </div>
        }
      >
        <div className="space-y-6 w-full">
          
          {/* Tool specific layouts */}
          {config.inputs.type === "single-color" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-3">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Visual Picker</span>
                <ColorPicker
                  color={activeColorState.rgba}
                  onChange={handleSelectRgba}
                  recentColors={[]}
                  triggerFavoritesRefresh={() => setRefreshTrigger(p => p + 1)}
                />
              </div>
              <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-3">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Manual Adjustment</span>
                <ColorInput
                  colorState={activeColorState}
                  onChange={handleColorChange}
                  onTextError={setTextError}
                  textError={textError}
                  primarySpace={config.inputs.primarySpace}
                />
              </div>
            </div>
          )}

          {/* Two Colors Layout (Contrast Checker) */}
          {activeTool.includes("contrast") && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Foreground */}
                <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-3">
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider">Text / Foreground</span>
                  <ColorPicker
                    color={activeColorState.rgba}
                    onChange={handleSelectRgba}
                  />
                  <ColorInput
                    colorState={activeColorState}
                    onChange={handleColorChange}
                    onTextError={setTextError}
                    textError={textError}
                    primarySpace="hex"
                  />
                </div>

                {/* Background */}
                <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-3">
                  <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">Background</span>
                  <ColorPicker
                    color={bgColor}
                    onChange={setBgColor}
                  />
                  <ColorInput
                    colorState={ColorEngine.fromRgba(bgColor)}
                    onChange={(st) => setBgColor(st.rgba)}
                    onTextError={setTextError}
                    textError={textError}
                    primarySpace="hex"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Multi Color Layout (Color Blender) */}
          {activeTool.includes("blender") && (
            <div className="border border-border rounded-3xl p-5 bg-card/30 space-y-5">
              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <span className="text-xs font-bold text-foreground">Color Blender Mix</span>
                
                {/* Blend steps select */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Steps:</span>
                  <select
                    value={blendStepsCount}
                    onChange={(e) => setBlendStepsCount(parseInt(e.target.value))}
                    className="bg-card border border-border rounded-lg text-xs p-1 focus:outline-none"
                  >
                    {[3, 5, 7, 9, 12].map(s => <option key={s} value={s}>{s} steps</option>)}
                  </select>
                </div>
              </div>

              {/* Swatch selections row */}
              <div className="grid grid-cols-2 gap-4">
                {blendColors.map((c, idx) => (
                  <div key={idx} className="space-y-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Color {idx + 1}</span>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={rgbToHex(c)}
                        onChange={(e) => {
                          const hexVal = e.target.value;
                          const parsed = ColorEngine.parse(hexVal);
                          if (parsed) {
                            setBlendColors(prev => prev.map((item, i) => i === idx ? parsed.rgba : item));
                          }
                        }}
                        className="h-9 w-9 rounded-xl border border-border cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={rgbToHex(c)}
                        onChange={(e) => {
                          const parsed = ColorEngine.parse(e.target.value);
                          if (parsed) {
                            setBlendColors(prev => prev.map((item, i) => i === idx ? parsed.rgba : item));
                          }
                        }}
                        className="w-full bg-card border border-border rounded-xl text-xs font-mono px-3"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Mode Select */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Blend Mode</span>
                <select
                  value={blendMode}
                  onChange={(e) => setBlendMode(e.target.value)}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs focus:outline-none"
                >
                  <option value="normal">Normal</option>
                  <option value="multiply">Multiply</option>
                  <option value="screen">Screen</option>
                  <option value="overlay">Overlay</option>
                  <option value="soft-light">Soft Light</option>
                  <option value="hard-light">Hard Light</option>
                  <option value="darken">Darken</option>
                  <option value="lighten">Lighten</option>
                  <option value="difference">Difference</option>
                </select>
              </div>

              {/* Result Steps visual rendering */}
              <div className="space-y-2 border-t border-border/40 pt-4">
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Blended Result Sequence</span>
                <div className="flex h-12 rounded-xl overflow-hidden border border-border shadow-xs">
                  {generateBlendSteps(blendColors, blendStepsCount, blendMode).map((c, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectRgba(c)}
                      style={{ backgroundColor: rgbToHex(c) }}
                      className="flex-1 hover:scale-105 transition-all"
                      title={rgbToHex(c)}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Gradient Studio */}
          {activeTool.includes("gradient") && (
            <ColorGradient
              colorState={activeColorState}
              onSelectColor={handleSelectRgba}
              triggerFavoritesRefresh={() => setRefreshTrigger(p => p + 1)}
            />
          )}

          {/* Palette Shades tab */}
          {config.inputs.type === "shades" && (
            <ColorPalette
              colorState={activeColorState}
              onSelectColor={handleSelectRgba}
              triggerFavoritesRefresh={() => setRefreshTrigger(p => p + 1)}
            />
          )}

          {/* Formula Details card */}
          <ColorFormula formula={config.formula} name={config.name} />

          {/* Mockup Previews */}
          <ColorExamples colorState={activeColorState} />
        </div>
      </ToolWorkspaceLayout>
    </div>
  );
}
