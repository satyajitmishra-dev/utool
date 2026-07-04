"use client";

import React from "react";

interface AIStreamingProps {
  active: boolean;
}

export function AIStreaming({ active }: AIStreamingProps) {
  if (!active) return null;

  return (
    <div className="flex items-center gap-1 py-2 px-1">
      <span className="text-xs text-muted-foreground italic">Streaming tokens</span>
      <div className="flex items-center gap-1 ml-1.5 mt-0.5">
        <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" />
      </div>
    </div>
  );
}
