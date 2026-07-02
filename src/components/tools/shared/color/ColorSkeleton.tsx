// src/components/tools/shared/color/ColorSkeleton.tsx

import React from "react";

export function ColorSkeleton() {
  return (
    <div className="w-full space-y-6 animate-pulse p-4">
      <div className="h-8 bg-muted rounded-lg w-1/3" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="h-48 bg-muted rounded-2xl" />
          <div className="h-32 bg-muted rounded-2xl" />
        </div>
        <div className="space-y-4">
          <div className="h-40 bg-muted rounded-2xl" />
          <div className="h-40 bg-muted rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
