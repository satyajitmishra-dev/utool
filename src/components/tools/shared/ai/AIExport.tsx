"use client";

import React, { useState } from "react";
import { Download, FileText, FileDown, Check, Clipboard } from "lucide-react";
import { downloadTextFile, downloadDocxFile, downloadPdfFile } from "@/lib/ai/downloads";

interface AIExportProps {
  content: string;
  title: string;
}

export function AIExport({ content, title }: AIExportProps) {
  const [copied, setCopied] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("Failed to copy:", e);
    }
  };

  const handleDownload = (format: "txt" | "md" | "docx" | "pdf") => {
    const filename = title.toLowerCase().replace(/\s+/g, "_");
    
    if (format === "txt" || format === "md") {
      downloadTextFile(content, filename, format);
    } else if (format === "docx") {
      downloadDocxFile(content, title);
    } else if (format === "pdf") {
      downloadPdfFile(content, title).catch(console.error);
    }
    setIsOpen(false);
  };

  if (!content) return null;

  return (
    <div className="relative inline-block text-left">
      <div className="flex items-center gap-1.5">
        {/* Copy Button */}
        <button
          type="button"
          onClick={handleCopy}
          className="p-2 border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground rounded-xl transition-colors duration-150"
          title="Copy to clipboard"
        >
          {copied ? <Check className="h-4 w-4 text-success" /> : <Clipboard className="h-4 w-4" />}
        </button>

        {/* Dropdown Toggle */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 px-3 py-2 border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground rounded-xl transition-colors duration-150"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export</span>
        </button>
      </div>

      {isOpen && (
        <>
          {/* Backdrop for closing */}
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          
          <div className="absolute right-0 mt-1.5 w-40 bg-popover border border-border rounded-xl shadow-lg z-20 overflow-hidden">
            <div className="py-1">
              <button
                type="button"
                onClick={() => handleDownload("md")}
                className="flex items-center gap-2.5 w-full text-left px-3 py-2 text-xs text-foreground hover:bg-muted font-medium transition-colors"
              >
                <FileText className="h-3.5 w-3.5 text-primary" />
                <span>Markdown (.md)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload("docx")}
                className="flex items-center gap-2.5 w-full text-left px-3 py-2 text-xs text-foreground hover:bg-muted font-medium transition-colors"
              >
                <FileDown className="h-3.5 w-3.5 text-success" />
                <span>MS Word (.doc)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload("pdf")}
                className="flex items-center gap-2.5 w-full text-left px-3 py-2 text-xs text-foreground hover:bg-muted font-medium transition-colors"
              >
                <FileDown className="h-3.5 w-3.5 text-error" />
                <span>PDF Document</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload("txt")}
                className="flex items-center gap-2.5 w-full text-left px-3 py-2 text-xs text-foreground hover:bg-muted font-medium transition-colors"
              >
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Plain Text (.txt)</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
