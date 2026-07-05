// src/components/developer/Result.tsx

import React from "react";
import { Download, ClipboardCopy, HardDrive } from "lucide-react";

interface DeveloperResultProps {
  toolSlug: string;
  outputType: "text" | "file" | "image" | "json" | "xml" | "yaml" | "cron" | "color" | "subnet" | "dns" | "ip" | "diff";
  value: any;
  wordWrap?: boolean;
  fontSize?: number;
}

export function DeveloperResult({
  toolSlug,
  outputType,
  value,
  wordWrap = true,
  fontSize = 14
}: DeveloperResultProps) {
  // Safe stringifier
  const getStringValue = () => {
    if (!value) return "";
    if (typeof value === "string") return value;
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  };

  const textVal = getStringValue();

  const [viewMode, setViewMode] = React.useState<"preview" | "code">("preview");
  const isImage = outputType === "image" || textVal.startsWith("data:image");

  if (isImage) {
    return (
      <div className="flex-1 border border-border/80 bg-card/25 rounded-2xl p-4 flex flex-col min-h-[300px]">
        {/* Toggle Header */}
        <div className="flex items-center justify-between mb-3 text-xs font-bold select-none border-b border-border/40 pb-2 shrink-0">
          <span className="text-muted-foreground">Output Panel</span>
          <div className="flex bg-muted/60 p-0.5 rounded-lg border border-border/50">
            <button
              onClick={() => setViewMode("preview")}
              className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
                viewMode === "preview" 
                  ? "bg-card text-foreground shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Visual Preview
            </button>
            <button
              onClick={() => setViewMode("code")}
              className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
                viewMode === "code" 
                  ? "bg-card text-foreground shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Raw Base64
            </button>
          </div>
        </div>

        {viewMode === "preview" ? (
          <div className="flex-1 flex items-center justify-center">
            {value ? (
              <div className="relative max-w-xs border border-border rounded-xl p-2 bg-muted/40 animate-in fade-in duration-150">
                <img src={value} alt="Encoded payload result" className="max-h-48 w-auto rounded-lg shadow-sm" />
              </div>
            ) : (
              <div className="text-xs font-bold text-muted-foreground">No image processed.</div>
            )}
          </div>
        ) : (
          <textarea
            readOnly
            value={textVal}
            placeholder="Base64 payload string..."
            style={{ fontSize: `${fontSize}px` }}
            className={`flex-1 w-full h-full bg-transparent resize-none focus:outline-none text-foreground font-mono leading-relaxed border-none scrollbar-thin ${
              wordWrap ? "white-space-pre-wrap" : "overflow-x-auto whitespace-pre"
            }`}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 border border-border/80 bg-card/25 rounded-2xl p-4 flex flex-col min-h-[300px]">
      <div className="flex items-center justify-between mb-2 text-xs font-bold text-muted-foreground select-none">
        <span>Result Panel</span>
        <span>{textVal.split("\n").length} lines</span>
      </div>
      <textarea
        readOnly
        value={textVal}
        placeholder="Output will be displayed here..."
        style={{ fontSize: `${fontSize}px` }}
        className={`flex-1 w-full h-full bg-transparent resize-none focus:outline-none text-foreground font-mono leading-relaxed border-none scrollbar-thin ${
          wordWrap ? "white-space-pre-wrap" : "overflow-x-auto whitespace-pre"
        }`}
      />
    </div>
  );
}
