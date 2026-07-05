// src/components/developer/Examples.tsx

import React from "react";
import { X, Sparkles, Play } from "lucide-react";
import { getDeveloperExamples, DeveloperExample } from "@/lib/developer/examples";

interface DeveloperExamplesProps {
  isOpen: boolean;
  onClose: () => void;
  toolSlug: string;
  onSelectExample: (example: DeveloperExample) => void;
}

export function DeveloperExamples({ isOpen, onClose, toolSlug, onSelectExample }: DeveloperExamplesProps) {
  if (!isOpen) return null;

  const examples = getDeveloperExamples(toolSlug);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm transition-all duration-200">
      <div className="relative w-full max-w-md border border-border bg-card rounded-2xl p-6 shadow-xl animate-in fade-in-50 zoom-in-95 duration-150 flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 pb-4 mb-4 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-primary" />
            <h3 className="text-sm font-bold text-foreground">Quick Test Samples</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Examples List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin">
          {examples.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-xs font-semibold">
              No examples available for this tool.
            </div>
          ) : (
            examples.map((ex, idx) => (
              <button
                key={idx}
                onClick={() => {
                  onSelectExample(ex);
                  onClose();
                }}
                className="w-full text-left p-3.5 bg-muted/40 border border-border/60 hover:bg-muted/70 hover:border-primary/20 rounded-xl flex items-center justify-between group transition-all"
              >
                <div>
                  <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-all">
                    {ex.title}
                  </h4>
                  <p className="text-[10px] text-muted-foreground mt-0.5 font-semibold">
                    Click to load this sample input and configurations.
                  </p>
                </div>
                <Play className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 transition-all ml-4" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
