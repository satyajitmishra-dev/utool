"use client";

import React from "react";

interface AdPlaceholderProps {
  size: string;
  className?: string;
  reason?: "offline" | "blocked" | "test";
}

export function AdPlaceholder({ reason }: AdPlaceholderProps) {
  // Collapse empty/blocked ad slots gracefully rather than showing promotional dark boxes
  if (reason !== "offline") {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card px-4 py-2 text-center text-xs text-muted-foreground">
      You are offline. Core browser-based tools remain available; cloud-assisted tools require a connection.
    </div>
  );
}
export default AdPlaceholder;
