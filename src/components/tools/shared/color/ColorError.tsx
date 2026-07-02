// src/components/tools/shared/color/ColorError.tsx

import React from "react";
import { AlertCircle } from "lucide-react";

interface ColorErrorProps {
  message?: string;
}

export function ColorError({ message }: ColorErrorProps) {
  if (!message) return null;

  return (
    <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-red-500/20 bg-red-500/5 text-red-500 text-xs leading-relaxed animate-in fade-in slide-in-from-top-2 duration-200">
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
      <span className="font-medium">{message}</span>
    </div>
  );
}
