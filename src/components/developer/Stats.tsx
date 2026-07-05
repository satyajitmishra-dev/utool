// src/components/developer/Stats.tsx

import React from "react";
import { Zap, HardDrive, ArrowRightLeft, Cpu } from "lucide-react";

interface DeveloperStatsProps {
  timeMs?: number;
  inputSize?: number;
  outputSize?: number;
  memoryUsage?: number; // in bytes
}

export function DeveloperStats({ timeMs, inputSize, outputSize, memoryUsage }: DeveloperStatsProps) {
  const formatBytes = (bytes?: number) => {
    if (bytes === undefined || bytes === null || isNaN(bytes)) return "0 B";
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getCompressionRatio = () => {
    if (!inputSize || !outputSize) return null;
    const ratio = ((inputSize - outputSize) / inputSize) * 100;
    return ratio.toFixed(1) + "%";
  };

  const compressionRatio = getCompressionRatio();

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-muted/20 border border-border/60 rounded-2xl p-4 text-xs font-semibold select-none">
      {/* 1. Execution Speed */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-xl">
          <Zap className="h-4 w-4 text-primary" />
        </div>
        <div>
          <div className="text-muted-foreground text-[10px] uppercase tracking-wider font-bold">Execution Speed</div>
          <div className="text-foreground font-bold">{timeMs !== undefined ? `${timeMs} ms` : "0 ms"}</div>
        </div>
      </div>

      {/* 2. Payload size */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-secondary/10 rounded-xl">
          <HardDrive className="h-4 w-4 text-secondary" />
        </div>
        <div>
          <div className="text-muted-foreground text-[10px] uppercase tracking-wider font-bold">Data Payload</div>
          <div className="text-foreground font-bold">{formatBytes(inputSize || 0)}</div>
        </div>
      </div>

      {/* 3. Compression ratio */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-success/10 rounded-xl">
          <ArrowRightLeft className="h-4 w-4 text-success" />
        </div>
        <div>
          <div className="text-muted-foreground text-[10px] uppercase tracking-wider font-bold">Diff Ratio</div>
          <div className="text-foreground font-bold">
            {compressionRatio && Number(outputSize) < Number(inputSize) ? `Saved ${compressionRatio}` : "0.0% change"}
          </div>
        </div>
      </div>

      {/* 4. Memory overhead */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-accent/10 rounded-xl">
          <Cpu className="h-4 w-4 text-accent" />
        </div>
        <div>
          <div className="text-muted-foreground text-[10px] uppercase tracking-wider font-bold">Memory Load</div>
          <div className="text-foreground font-bold">
            {memoryUsage ? formatBytes(memoryUsage) : "Minimal (Local)"}
          </div>
        </div>
      </div>
    </div>
  );
}
