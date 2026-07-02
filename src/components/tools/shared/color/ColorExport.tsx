// src/components/tools/shared/color/ColorExport.tsx

import React, { useState } from "react";
import { Code, Copy, Check } from "lucide-react";
import { ColorState } from "@/lib/color/engine";
import { exportToCss, exportToScss, exportToLess, exportToTailwind, exportToDesignTokens, exportToFigmaTokens, exportToAndroidXml, exportToSwift, exportToSwiftUi, exportToCompose, exportToFlutter, exportToReactNative } from "@/lib/color/export";
import { copyToClipboard } from "@/lib/color/clipboard";

interface ColorExportProps {
  colorState: ColorState;
  paletteColors?: any[]; // optional additional colors for batch export
  isOpen: boolean;
  onClose: () => void;
}

export function ColorExport({
  colorState,
  paletteColors = [],
  isOpen,
  onClose
}: ColorExportProps) {
  const [platform, setPlatform] = useState<"web" | "mobile" | "tokens">("web");
  const [format, setFormat] = useState<string>("css");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Compile active colors list for export (either workspace single color, or shades list, or a custom palette)
  const activeColors = paletteColors.length > 0 
    ? paletteColors 
    : [colorState.rgba];

  // Map formats to exporters
  const getExportedCode = (): string => {
    switch (format) {
      // Web
      case "css": return exportToCss(activeColors);
      case "scss": return exportToScss(activeColors);
      case "less": return exportToLess(activeColors);
      case "tailwind": return exportToTailwind(activeColors);
      
      // Mobile
      case "swift": return exportToSwift(activeColors);
      case "swiftui": return exportToSwiftUi(activeColors);
      case "compose": return exportToCompose(activeColors);
      case "flutter": return exportToFlutter(activeColors);
      case "reactnative": return exportToReactNative(activeColors);

      // Tokens
      case "json": return exportToDesignTokens(activeColors);
      case "figma": return exportToFigmaTokens(activeColors);
      case "androidxml": return exportToAndroidXml(activeColors);
      default: return exportToCss(activeColors);
    }
  };

  const handleCopy = async () => {
    const success = await copyToClipboard(getExportedCode(), `${format.toUpperCase()} export`);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code className="h-5 w-5 text-primary" />
            <h3 className="font-bold text-foreground">Export Design Tokens</h3>
          </div>
          <button
            onClick={onClose}
            className="text-xs text-muted-foreground hover:text-foreground font-semibold"
          >
            Close
          </button>
        </div>

        {/* Platform Selector Tabs */}
        <div className="flex border-b border-border bg-muted/20">
          {(["web", "mobile", "tokens"] as const).map(p => (
            <button
              key={p}
              onClick={() => {
                setPlatform(p);
                // set default formats for each platform
                if (p === "web") setFormat("css");
                else if (p === "mobile") setFormat("reactnative");
                else setFormat("json");
              }}
              className={`flex-1 py-3 text-xs font-bold border-b-2 capitalize transition-all ${
                platform === p
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-4 gap-4">
          
          {/* Format Sub-selector */}
          <div className="md:col-span-1 flex flex-col gap-1">
            {platform === "web" && (
              <>
                {["css", "scss", "less", "tailwind"].map(f => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`text-left px-3 py-2 text-xs font-bold rounded-lg capitalize transition-all ${
                      format === f ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </>
            )}

            {platform === "mobile" && (
              <>
                {["reactnative", "flutter", "swift", "swiftui", "compose"].map(f => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`text-left px-3 py-2 text-xs font-bold rounded-lg capitalize transition-all ${
                      format === f ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50"
                    }`}
                  >
                    {f === "reactnative" ? "React Native" : f === "swiftui" ? "SwiftUI" : f === "compose" ? "Jetpack Compose" : f}
                  </button>
                ))}
              </>
            )}

            {platform === "tokens" && (
              <>
                {["json", "figma", "androidxml"].map(f => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`text-left px-3 py-2 text-xs font-bold rounded-lg capitalize transition-all ${
                      format === f ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50"
                    }`}
                  >
                    {f === "json" ? "Design Tokens" : f === "figma" ? "Figma Tokens" : "Android XML"}
                  </button>
                ))}
              </>
            )}
          </div>

          {/* Code Viewer Panel */}
          <div className="md:col-span-3 flex flex-col border border-border rounded-2xl overflow-hidden bg-muted/10 h-64 md:h-auto">
            {/* Toolbar */}
            <div className="bg-muted/30 px-4 py-2 border-b border-border flex items-center justify-between shrink-0">
              <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase">{format} snippet</span>
              <button
                onClick={handleCopy}
                className="py-1 px-2.5 rounded-md border border-border bg-card hover:bg-muted text-foreground transition-all flex items-center gap-1 text-[10px] font-bold"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>Copy</span>
              </button>
            </div>
            
            {/* Code */}
            <pre className="flex-1 p-4 overflow-auto font-mono text-xs text-foreground bg-card/60 select-all leading-relaxed whitespace-pre">
              {getExportedCode()}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
