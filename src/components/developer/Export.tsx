// src/components/developer/Export.tsx

import React from "react";
import { X, Download, Printer, Copy, FileText } from "lucide-react";
import { exportToFormat, printContent } from "@/lib/developer/download";
import { trackToolInteraction } from "@/lib/developer/analytics";

interface DeveloperExportProps {
  isOpen: boolean;
  onClose: () => void;
  content: string;
  toolSlug: string;
}

export function DeveloperExport({ isOpen, onClose, content, toolSlug }: DeveloperExportProps) {
  if (!isOpen) return null;

  const handleExport = (format: "txt" | "json" | "csv" | "md") => {
    trackToolInteraction(toolSlug, "download");
    exportToFormat(content, format, `utool_${toolSlug}_export`);
    onClose();
  };

  const handlePrint = () => {
    printContent(content, `UTool - ${toolSlug} Output`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm transition-all duration-200">
      <div className="relative w-full max-w-md border border-border bg-card rounded-2xl p-6 shadow-xl animate-in fade-in-50 zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 pb-4 mb-4">
          <div className="flex items-center gap-2">
            <Download className="h-4.5 w-4.5 text-primary" />
            <h3 className="text-sm font-bold text-foreground">Export Document</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content formats grid */}
        <div className="grid grid-cols-2 gap-3 text-xs font-semibold py-2">
          <button
            onClick={() => handleExport("txt")}
            className="flex items-center gap-2 p-3 bg-muted/40 border border-border/60 hover:bg-muted/70 hover:border-primary/20 rounded-xl text-left text-foreground transition-all"
          >
            <FileText className="h-4.5 w-4.5 text-blue-500" />
            <div>
              <div className="font-bold">Text File (.txt)</div>
              <div className="text-[10px] text-muted-foreground font-medium">Download raw string file</div>
            </div>
          </button>

          <button
            onClick={() => handleExport("json")}
            className="flex items-center gap-2 p-3 bg-muted/40 border border-border/60 hover:bg-muted/70 hover:border-primary/20 rounded-xl text-left text-foreground transition-all"
          >
            <FileText className="h-4.5 w-4.5 text-amber-500" />
            <div>
              <div className="font-bold">JSON Data (.json)</div>
              <div className="text-[10px] text-muted-foreground font-medium">Export structured JSON model</div>
            </div>
          </button>

          <button
            onClick={() => handleExport("csv")}
            className="flex items-center gap-2 p-3 bg-muted/40 border border-border/60 hover:bg-muted/70 hover:border-primary/20 rounded-xl text-left text-foreground transition-all"
          >
            <FileText className="h-4.5 w-4.5 text-emerald-500" />
            <div>
              <div className="font-bold">CSV Grid (.csv)</div>
              <div className="text-[10px] text-muted-foreground font-medium">Comma-separated tabular columns</div>
            </div>
          </button>

          <button
            onClick={() => handleExport("md")}
            className="flex items-center gap-2 p-3 bg-muted/40 border border-border/60 hover:bg-muted/70 hover:border-primary/20 rounded-xl text-left text-foreground transition-all"
          >
            <FileText className="h-4.5 w-4.5 text-purple-500" />
            <div>
              <div className="font-bold">Markdown (.md)</div>
              <div className="text-[10px] text-muted-foreground font-medium">Export as formatted Markdown document</div>
            </div>
          </button>
        </div>

        {/* Separator / Print option */}
        <div className="border-t border-border/80 pt-4 mt-4 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Additional Actions</span>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-border/80 hover:bg-muted/40 text-muted-foreground rounded-xl transition-all text-xs font-bold"
          >
            <Printer className="h-4 w-4" />
            Send to Printer
          </button>
        </div>
      </div>
    </div>
  );
}
