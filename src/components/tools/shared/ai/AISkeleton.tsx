"use client";

import React, { useEffect, useState } from "react";

interface AISkeletonProps {
  stage: "idle" | "thinking" | "generating" | "completed" | "error";
}

export function AISkeleton({ stage }: AISkeletonProps) {
  const [dots, setDots] = useState("");

  useEffect(() => {
    if (stage !== "thinking" && stage !== "generating") return;
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "" : prev + "."));
    }, 400);
    return () => clearInterval(interval);
  }, [stage]);

  if (stage === "idle" || stage === "completed" || stage === "error") return null;

  return (
    <div className="space-y-4 p-6 border border-border bg-card rounded-2xl animate-pulse">
      <div className="flex items-center gap-3">
        <div className="h-3 w-3 bg-primary rounded-full animate-bounce" />
        <span className="text-sm font-semibold text-foreground">
          {stage === "thinking" ? `Thinking${dots}` : `Generating tokens${dots}`}
        </span>
      </div>

      <div className="space-y-2">
        <div className="h-4 bg-muted rounded-md w-full" />
        <div className="h-4 bg-muted rounded-md w-11/12" />
        <div className="h-4 bg-muted rounded-md w-4/5" />
        <div className="h-4 bg-muted rounded-md w-2/3" />
      </div>

      <div className="pt-4 border-t border-border flex items-center justify-between">
        <div className="h-3 bg-muted rounded w-1/4" />
        <div className="h-3 bg-muted rounded w-1/6" />
      </div>
    </div>
  );
}
