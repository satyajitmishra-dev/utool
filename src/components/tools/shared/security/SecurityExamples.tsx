// src/components/tools/shared/security/SecurityExamples.tsx

import React from "react";
import { Sparkles, Terminal } from "lucide-react";

interface SecurityExamplesProps {
  examples: Array<{ title: string; description: string; input: string }>;
  onSelect: (input: string) => void;
}

export function SecurityExamples({ examples, onSelect }: SecurityExamplesProps) {
  if (!examples || examples.length === 0) return null;

  return (
    <div className="space-y-4 select-text">
      
      {/* Header */}
      <div className="flex items-center gap-1.5 text-foreground font-bold">
        <Sparkles className="h-4.5 w-4.5 text-primary" />
        <span className="text-xs uppercase tracking-wider">Example Templates</span>
      </div>

      {/* Grid of Examples */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {examples.map((item, idx) => (
          <div
            key={idx}
            onClick={() => onSelect(item.input)}
            className="p-4 border border-border/80 rounded-2xl bg-card/20 hover:border-primary/45 transition-all cursor-pointer space-y-1.5 hover:shadow-2xs"
          >
            <div className="flex items-center gap-1">
              <Terminal className="h-3.5 w-3.5 text-primary" />
              <h5 className="text-xs font-bold text-foreground">{item.title}</h5>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed leading-relaxed font-sans">{item.description}</p>
            <div className="bg-black/30 p-1.5 rounded-lg border border-border/40 font-mono text-[10px] text-primary truncate max-w-full">
              {item.input}
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
