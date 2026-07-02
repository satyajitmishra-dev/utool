// src/components/tools/shared/security/SecurityExport.tsx

import React from "react";
import { X, FileText, FileCode, Sheet } from "lucide-react";
import { downloadFile, downloadAsJson, downloadAsCsv } from "@/lib/security/download";

interface SecurityExportProps {
  isOpen: boolean;
  onClose: () => void;
  toolSlug: string;
  result: string;
}

export function SecurityExport({
  isOpen,
  onClose,
  toolSlug,
  result
}: SecurityExportProps) {
  if (!isOpen) return null;

  const handleDownloadTxt = () => {
    downloadFile(result, `${toolSlug}-output.txt`);
    onClose();
  };

  const handleDownloadJson = () => {
    const data = {
      tool: toolSlug,
      timestamp: new Date().toISOString(),
      output: result
    };
    downloadAsJson(data, `${toolSlug}-output.json`);
    onClose();
  };

  const handleDownloadCsv = () => {
    const headers = ["Tool", "ExportTime", "Result"];
    const rows = [[toolSlug, new Date().toISOString(), result]];
    downloadAsCsv(headers, rows, `${toolSlug}-output.csv`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h3 className="font-bold text-foreground">Export Calculations</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Export options grid */}
        <div className="p-6 space-y-4">
          <p className="text-xs text-muted-foreground">Select your desired file format. All formatting is compiled inside your browser's local sandbox memory.</p>
          
          <div className="grid grid-cols-1 gap-3">
            <button
              onClick={handleDownloadTxt}
              disabled={!result}
              className="p-3.5 border border-border rounded-2xl bg-card hover:bg-muted text-left transition-all flex items-center gap-3 disabled:opacity-40 disabled:pointer-events-none group"
            >
              <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-foreground block group-hover:text-primary transition-all">Plain Text File (.txt)</span>
                <span className="text-[10px] text-muted-foreground">Download standard output string layout.</span>
              </div>
            </button>

            <button
              onClick={handleDownloadJson}
              disabled={!result}
              className="p-3.5 border border-border rounded-2xl bg-card hover:bg-muted text-left transition-all flex items-center gap-3 disabled:opacity-40 disabled:pointer-events-none group"
            >
              <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                <FileCode className="h-4.5 w-4.5" />
              </div>
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-foreground block group-hover:text-primary transition-all">JSON Structured Data (.json)</span>
                <span className="text-[10px] text-muted-foreground">Saves calculations metadata properties block.</span>
              </div>
            </button>

            <button
              onClick={handleDownloadCsv}
              disabled={!result}
              className="p-3.5 border border-border rounded-2xl bg-card hover:bg-muted text-left transition-all flex items-center gap-3 disabled:opacity-40 disabled:pointer-events-none group"
            >
              <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                <Sheet className="h-4.5 w-4.5" />
              </div>
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-foreground block group-hover:text-primary transition-all">Comma Separated CSV (.csv)</span>
                <span className="text-[10px] text-muted-foreground">Useful for importing database tables logs.</span>
              </div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-muted/20 border-t border-border/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-border text-xs font-bold hover:bg-muted transition-all"
          >
            Cancel
          </button>
        </div>

      </div>
    </div>
  );
}
