"use client";

import React from "react";
import { Sparkles, MessageSquare, ArrowRightLeft, FileCode, CheckCircle } from "lucide-react";

interface AIResultActionsProps {
  onActionTriggered: (instruction: string) => void;
}

export function AIResultActions({ onActionTriggered }: AIResultActionsProps) {
  const actions = [
    { label: "Improve", instruction: "Improve the overall quality, flow, and coherence of the output." },
    { label: "Rewrite", instruction: "Rewrite this completely while preserving the core facts." },
    { label: "Explain", instruction: "Explain the generated result in simpler terms." },
    { label: "Simplify", instruction: "Simplify the vocabulary and sentence structures." },
    { label: "Shorter", instruction: "Summarize this or make it significantly shorter." },
    { label: "Longer", instruction: "Elaborate further on this and make it longer." },
    { label: "Fix Grammar", instruction: "Fix any grammar, spelling, or punctuation mistakes." },
    { label: "Professional Tone", instruction: "Rewrite this in a highly professional and formal corporate tone." },
    { label: "Friendly Tone", instruction: "Rewrite this in a warm, casual, and friendly tone." }
  ];

  return (
    <div className="space-y-2">
      <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        Quick Refinement Chips
      </div>
      <div className="flex flex-wrap gap-1.5">
        {actions.map((act) => (
          <button
            key={act.label}
            type="button"
            onClick={() => onActionTriggered(act.instruction)}
            className="px-2.5 py-1.5 text-[11px] font-semibold bg-muted hover:bg-primary/10 hover:text-primary border border-border hover:border-primary/20 text-muted-foreground rounded-lg transition-all duration-150"
          >
            {act.label}
          </button>
        ))}
      </div>
    </div>
  );
}
