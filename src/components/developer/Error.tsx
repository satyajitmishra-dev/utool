// src/components/developer/Error.tsx

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { DeveloperError } from "@/lib/developer/errors";

interface DeveloperErrorProps {
  error: DeveloperError;
  onRetry?: () => void;
}

export function DeveloperErrorPanel({ error, onRetry }: DeveloperErrorProps) {
  return (
    <div className="flex flex-col md:flex-row gap-4 border border-destructive/20 bg-destructive/5 rounded-2xl p-5 text-xs font-semibold animate-in fade-in duration-200">
      <div className="p-2 bg-destructive/10 rounded-xl self-start">
        <AlertTriangle className="h-5 w-5 text-destructive" />
      </div>
      
      <div className="flex-1 space-y-2">
        <div className="text-sm font-bold text-destructive">
          {error.reason}
          {error.line !== undefined && (
            <span className="text-[10px] font-bold px-2 py-0.5 ml-2 rounded-md bg-destructive/10 text-destructive border border-destructive/15">
              Line {error.line}{error.column !== undefined ? `, Col ${error.column}` : ""}
            </span>
          )}
        </div>
        
        <p className="text-muted-foreground leading-relaxed">
          {error.solution}
        </p>

        {onRetry && (
          <button
            onClick={onRetry}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-destructive text-destructive-foreground font-bold rounded-lg hover:bg-destructive/90 transition-all text-[10px] uppercase tracking-wider"
          >
            <RefreshCw className="h-3 w-3" />
            Retry execution
          </button>
        )}
      </div>
    </div>
  );
}
