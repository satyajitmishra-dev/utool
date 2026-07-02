// src/components/tools/shared/security/SecurityEmptyState.tsx

import React from "react";
import { Terminal, ShieldAlert } from "lucide-react";

interface SecurityEmptyStateProps {
  title?: string;
  description?: string;
}

export function SecurityEmptyState({
  title = "Awaiting Input Data",
  description = "Enter keys, passwords, or hashes inside the input panel to trigger the security analysis engine."
}: SecurityEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 border border-dashed border-border rounded-3xl bg-muted/5 min-h-48 space-y-3">
      <div className="h-10 w-10 rounded-full bg-primary/5 flex items-center justify-center text-primary">
        <Terminal className="h-5 w-5" />
      </div>
      <div className="space-y-1">
        <h5 className="text-xs font-bold text-foreground uppercase tracking-wider">{title}</h5>
        <p className="text-[11px] text-muted-foreground max-w-xs leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
