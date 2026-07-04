"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { AI_TEMPLATES, AITemplate } from "@/lib/ai/templates";

interface AIExamplesProps {
  toolId: string;
  onSelect: (inputs: Record<string, any>) => void;
}

export function AIExamples({ toolId, onSelect }: AIExamplesProps) {
  // Find templates matching active tool
  const templates = AI_TEMPLATES.filter((t) => t.toolId === toolId);

  if (templates.length === 0) return null;

  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        Sample Presets
      </label>
      <div className="flex flex-wrap gap-2">
        {templates.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => onSelect(tpl.inputs)}
            className="px-3 py-1.5 text-xs font-semibold bg-card hover:bg-muted border border-border text-foreground rounded-lg transition-colors duration-150 text-left truncate max-w-[200px]"
            title={tpl.description}
          >
            {tpl.title}
          </button>
        ))}
      </div>
    </div>
  );
}
