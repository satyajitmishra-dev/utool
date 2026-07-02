// src/components/tools/shared/security/SecuritySkeleton.tsx

import React from "react";

export function SecuritySkeleton() {
  return (
    <div className="w-full space-y-6 animate-pulse">
      <div className="h-6 w-1/4 bg-border rounded-lg" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="h-32 w-full bg-border rounded-2xl" />
          <div className="h-20 w-full bg-border rounded-2xl" />
        </div>
        <div className="space-y-4">
          <div className="h-48 w-full bg-border rounded-2xl" />
          <div className="h-24 w-full bg-border rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
