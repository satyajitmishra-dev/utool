// src/components/system/ExperienceProgressPipeline.tsx

"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Check, Loader2, Play, Pause, X, Sparkles, Clock, AlertCircle } from "lucide-react";
import { useExperience } from "@/context/ExperienceContext";
import { cn } from "@/utils/cn";

export function ExperienceProgressPipeline() {
  const {
    stages,
    activeStage,
    progressPercent,
    t,
    dismiss,
    language,
    connectionQuality,
  } = useExperience();

  const [paused, setPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Default pipeline if tool doesn't specify one
  const defaultStages = [
    "uploading",
    "validating",
    "reading",
    "preparing",
    "processing",
    "optimizing",
    "generating",
    "finalizing",
  ];

  const activeStages = stages.length > 0 ? stages : defaultStages;
  const currentStageIndex = activeStages.indexOf(activeStage);

  // Time tracking effect
  useEffect(() => {
    if (paused) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [paused]);

  // Reset elapsed time when starting a new pipeline
  useEffect(() => {
    setElapsedSeconds(0);
  }, [activeStage]);

  // Compute estimated remaining seconds
  const getEstimatedRemaining = () => {
    if (progressPercent <= 5) return "...";
    const totalEst = (elapsedSeconds / progressPercent) * 100;
    const remaining = Math.max(0, Math.round(totalEst - elapsedSeconds));
    return `${remaining}s`;
  };

  const remainingTime = getEstimatedRemaining();

  const handlePauseToggle = () => {
    setPaused(!paused);
    toast.info(
      paused
        ? (language === "en" ? "Processing resumed." : "تم استئناف المعالجة.")
        : (language === "en" ? "Processing paused." : "تم إيقاف المعالجة مؤقتاً.")
    );
  };

  return (
    <div className={cn("w-full max-w-xl mx-auto flex flex-col gap-6 text-center select-none animate-fade-in", language === "ar" && "rtl")}>
      
      {/* Outer Pipeline Card wrapper */}
      <div className="glass-card p-6 md:p-8 rounded-3xl border border-border bg-card/40 backdrop-blur-md shadow-xl flex flex-col gap-5 text-left">
        
        {/* Title Bar */}
        <div className="flex justify-between items-center pb-3 border-b border-border/40">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary flex items-center gap-1.5">
            <Sparkles size={12} className="animate-pulse" />
            {language === "en" ? "Operational Pipeline" : "خط المعالجة النشط"}
          </span>
          <span className="text-xs font-bold text-foreground font-mono bg-muted px-2 py-0.5 rounded-full">
            {progressPercent}%
          </span>
        </div>

        {/* Dynamic Progress Bar */}
        <div className="w-full h-3 bg-muted rounded-full overflow-hidden border border-border/20 relative">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ ease: "easeOut", duration: 0.3 }}
            className="h-full bg-linear-to-r from-primary via-secondary to-accent rounded-full"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.15),transparent)] w-1/2 animate-shimmer" />
        </div>

        {/* Network speed adapt alerts */}
        {connectionQuality === "slow" && (
          <div className="bg-yellow-500/5 border border-yellow-500/10 p-3 rounded-xl flex items-start gap-2.5 text-xs text-yellow-600">
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <div>
              <strong>{language === "en" ? "Slow Network Quality" : "جودة اتصال بطيئة"}</strong>
              <p className="opacity-80 text-[10px] mt-0.5">
                {language === "en" ? "Large uploads may take longer. UI adapts automatically." : "عمليات الرفع الكبيرة قد تستغرق وقتاً أطول. جاري تكييف الواجهة."}
              </p>
            </div>
          </div>
        )}

        {/* Steps checklist layout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
          {activeStages.map((stageKey, idx) => {
            const isCompleted = idx < currentStageIndex;
            const isActive = idx === currentStageIndex;
            const isUpcoming = idx > currentStageIndex;
            const stageLabel = t.stages[stageKey] || stageKey;

            return (
              <div
                key={stageKey}
                className={cn(
                  "flex items-center gap-3 p-2.5 rounded-xl border transition-all text-xs font-semibold",
                  isActive
                    ? "border-primary/20 bg-primary/5 text-foreground scale-[1.01]"
                    : isCompleted
                    ? "border-emerald-500/10 bg-emerald-500/5 text-muted-foreground"
                    : "border-transparent text-muted-foreground/50"
                )}
              >
                <div className="shrink-0">
                  {isCompleted ? (
                    <div className="w-5 h-5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center">
                      <Check size={11} className="stroke-[3]" />
                    </div>
                  ) : isActive ? (
                    <Loader2 size={16} className="text-primary animate-spin" />
                  ) : (
                    <div className="w-5 h-5 border border-border/40 rounded-full flex items-center justify-center text-[9px] font-bold">
                      {idx + 1}
                    </div>
                  )}
                </div>
                <span className="truncate flex-1 text-left">{stageLabel}</span>
              </div>
            );
          })}
        </div>

        {/* Subtitle Telemetry Stats */}
        <div className="flex justify-between items-center text-[10px] text-muted-foreground pt-3 border-t border-border/40">
          <div className="flex items-center gap-1">
            <Clock size={11} />
            <span>Elapsed: {elapsedSeconds}s</span>
          </div>
          <div>
            <span>Estimated Remaining: </span>
            <span className="font-bold text-foreground font-mono">{remainingTime}</span>
          </div>
        </div>

        {/* Controls Panel */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={handlePauseToggle}
            className="flex items-center justify-center gap-2 rounded-full border border-border bg-card/60 backdrop-blur-xs px-5 py-2 text-xs font-bold text-foreground hover:bg-muted/80 cursor-pointer"
          >
            {paused ? <Play size={12} /> : <Pause size={12} />}
            <span>{paused ? "Resume" : "Pause"}</span>
          </button>
          <button
            onClick={dismiss}
            className="flex items-center justify-center gap-2 rounded-full border border-red-500/10 bg-red-500/5 hover:bg-red-500/10 px-5 py-2 text-xs font-bold text-red-500 cursor-pointer"
          >
            <X size={12} />
            <span>Cancel</span>
          </button>
        </div>

      </div>
    </div>
  );
}

import { toast } from "sonner";
export default ExperienceProgressPipeline;
