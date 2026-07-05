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

  if (outputType === "image") {
    return (
      <div className="flex-1 border border-border/80 bg-card/25 rounded-2xl p-4 flex flex-col min-h-[300px] items-center justify-center">
        <div className="text-xs font-bold text-muted-foreground w-full mb-4 select-none">Output Preview</div>
        {value ? (
          <div className="relative max-w-xs border border-border rounded-xl p-2 bg-muted/40">
            <img src={value} alt="Encoded payload result" className="max-h-48 w-auto rounded-lg shadow-sm" />
          </div>
        ) : (
          <div className="text-xs font-bold text-muted-foreground">No image processed.</div>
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
