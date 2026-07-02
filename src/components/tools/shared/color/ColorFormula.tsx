// src/components/tools/shared/color/ColorFormula.tsx

import React from "react";
import { HelpCircle, RefreshCw } from "lucide-react";

interface ColorFormulaProps {
  formula: string;
  name: string;
}

export function ColorFormula({ formula, name }: ColorFormulaProps) {
  if (!formula) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -z-10" />
      
      <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
        <HelpCircle className="h-4.5 w-4.5 text-primary" />
        <span>Conversion Formula: {name}</span>
      </h3>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-muted/30 p-4 rounded-xl border border-border/50">
        <div className="space-y-1">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Calculation Details</p>
          <p className="text-xs text-foreground leading-relaxed">
            The Color Engine processes conversions in high-precision floating point coordinates on your client CPU.
          </p>
        </div>
        
        <div className="flex items-center gap-2.5 bg-card px-3.5 py-2.5 rounded-lg border border-border shadow-xs shrink-0 self-start sm:self-center max-w-full overflow-x-auto">
          <RefreshCw className="h-3.5 w-3.5 text-primary shrink-0 animate-pulse" />
          <span className="text-xs font-mono font-bold text-foreground whitespace-pre-wrap">{formula}</span>
        </div>
      </div>
    </div>
  );
}
