"use client";

import React from "react";
import { CheckCircle2, Circle } from "lucide-react";

interface WorkflowStep {
  id: string;
  name: string;
  status: "pending" | "processing" | "completed";
}

interface AIProgressProps {
  steps: WorkflowStep[];
  currentStepId: string;
}

export function AIProgress({ steps, currentStepId }: AIProgressProps) {
  if (steps.length <= 1) return null;

  return (
    <div className="w-full py-4 px-2 border-b border-border">
      <div className="flex items-center justify-between max-w-xl mx-auto">
        {steps.map((step, index) => {
          const isCompleted = step.status === "completed";
          const isProcessing = step.status === "processing" || step.id === currentStepId;

          return (
            <React.Fragment key={step.id}>
              {/* Step circle */}
              <div className="flex flex-col items-center gap-1.5 flex-1 relative">
                <div
                  className={`h-7 w-7 rounded-full flex items-center justify-center border text-xs font-bold transition-all duration-300 ${
                    isCompleted
                      ? "bg-success text-white border-success"
                      : isProcessing
                      ? "bg-primary text-white border-primary shadow-sm shadow-primary/20 scale-105"
                      : "bg-muted text-muted-foreground border-border"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-4.5 w-4.5" />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </div>
                <span
                  className={`text-[11px] font-semibold text-center truncate max-w-[80px] md:max-w-none ${
                    isProcessing || isCompleted ? "text-foreground font-bold" : "text-muted-foreground"
                  }`}
                >
                  {step.name}
                </span>
              </div>

              {/* Connecting line */}
              {index < steps.length - 1 && (
                <div
                  className={`h-0.5 flex-1 mx-2 transition-all duration-500 rounded-full ${
                    isCompleted ? "bg-success" : "bg-border"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
