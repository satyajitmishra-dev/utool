"use client";

import React from "react";
import { Cpu, Zap, BrainCircuit } from "lucide-react";
import { ModelType } from "@/lib/ai/models";

interface AIModelSelectorProps {
  value: ModelType;
  onChange: (value: ModelType) => void;
}

export function AIModelSelector({ value, onChange }: AIModelSelectorProps) {
  const options: { value: ModelType; label: string; desc: string; icon: any; badge?: string }[] = [
    {
      value: "fast",
      label: "Fast Mode",
      desc: "Llama 3.1 8B — Best for quick, simple text tasks.",
      icon: Zap,
      badge: "Cheapest"
    },
    {
      value: "balanced",
      label: "Balanced Mode",
      desc: "Smart model routing based on prompt size.",
      icon: Cpu
    },
    {
      value: "smart",
      label: "Smart Mode",
      desc: "Llama 3.3 70B — Maximum accuracy for code & essays.",
      icon: BrainCircuit,
      badge: "Premium"
    }
  ];

  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
        AI Intelligence Level
      </label>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {options.map((opt) => {
          const Icon = opt.icon;
          const isActive = value === opt.value;

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`p-3 text-left border rounded-xl flex items-start gap-3 transition-all duration-200 ${
                isActive
                  ? "border-primary bg-primary/5 shadow-xs shadow-primary/5"
                  : "border-border bg-card hover:bg-muted/40"
              }`}
            >
              <div
                className={`p-2 rounded-lg border ${
                  isActive ? "bg-primary text-white border-primary" : "bg-muted text-muted-foreground border-border"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 justify-between">
                  <span className="text-xs font-bold text-foreground">{opt.label}</span>
                  {opt.badge && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        opt.value === "fast" ? "bg-success/15 text-success" : "bg-primary/15 text-primary"
                      }`}
                    >
                      {opt.badge}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground leading-normal truncate">
                  {opt.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
