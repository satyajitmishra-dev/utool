// src/components/tools/shared/security/SecurityFormula.tsx

import React from "react";
import { HelpCircle, Brain, RefreshCw } from "lucide-react";

interface SecurityFormulaProps {
  formula: string;
  name: string;
  complexity: {
    time: string;
    space: string;
  };
}

export function SecurityFormula({ formula, name, complexity }: SecurityFormulaProps) {
  return (
    <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-4 select-text">
      
      {/* Label Title */}
      <div className="flex items-center gap-1.5 text-foreground font-bold">
        <Brain className="h-4.5 w-4.5 text-primary" />
        <span className="text-xs uppercase tracking-wider">How it works & Mathematics</span>
      </div>

      <div className="space-y-3">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase">Core Logic ({name})</span>
          <p className="text-xs text-muted-foreground leading-relaxed font-sans">{formula}</p>
        </div>

        {/* Complexity specifications */}
        <div className="grid grid-cols-2 gap-4 border-t border-border/40 pt-3">
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold text-muted-foreground uppercase">Time Complexity</span>
            <code className="text-xs font-mono font-bold text-primary">{complexity.time}</code>
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold text-muted-foreground uppercase">Space Complexity</span>
            <code className="text-xs font-mono font-bold text-primary">{complexity.space}</code>
          </div>
        </div>
      </div>

    </div>
  );
}
