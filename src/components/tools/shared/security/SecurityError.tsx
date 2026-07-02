// src/components/tools/shared/security/SecurityError.tsx

import React from "react";
import { AlertOctagon } from "lucide-react";

interface SecurityErrorProps {
  message?: string;
  onRetry?: () => void;
}

export function SecurityError({ message = "An unexpected security calculation error occurred.", onRetry }: SecurityErrorProps) {
  return (
    <div className="flex flex-col items-center text-center p-8 border border-red-500/20 rounded-3xl bg-red-500/5 space-y-4">
      <AlertOctagon className="h-10 w-10 text-red-500 animate-bounce" />
      <div className="space-y-1">
        <h4 className="text-sm font-bold text-foreground">Operational Error</h4>
        <p className="text-xs text-muted-foreground max-w-sm">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 rounded-xl bg-red-500 text-white text-xs font-bold hover:bg-red-600 transition-all shadow-xs"
        >
          Reset Engine
        </button>
      )}
    </div>
  );
}
