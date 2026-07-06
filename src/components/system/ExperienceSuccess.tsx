// src/components/system/ExperienceSuccess.tsx

"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2, Download, Copy, Share2, ArrowRight,
  Sparkles, Clock, HardDrive, Cpu, Trophy, Star
} from "lucide-react";
import { CanvasConfetti, SlideUp, ScaleIn } from "./ExperienceAnimation";
import { useExperience } from "@/context/ExperienceContext";
import { ExperienceRecommendations } from "./ExperienceRecommendations";
import { RegistryTool } from "@/types/tool-registry";
import { cn } from "@/utils/cn";

export interface ExperienceSuccessProps {
  onReset?: () => void;
  tool?: RegistryTool;
  className?: string;
}

export function ExperienceSuccess({ onReset, tool, className }: ExperienceSuccessProps) {
  const { successMetrics, t, dismiss, language } = useExperience();
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Check reduced-motion setting
  useEffect(() => {
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      setPrefersReducedMotion(mediaQuery.matches);
    }
  }, []);

  // Show Toast once on load
  useEffect(() => {
    toast.success(t.success.title);
  }, [t.success.title]);

  const handleCopyResults = () => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success(t.common.copied);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({
        title: `UTool - ${tool?.name || "Conversion Complete"}`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      handleCopyResults();
    }
  };

  const handleDownload = () => {
    toast.success(t.common.downloaded);
  };

  const handleRate = (stars: number) => {
    setRating(stars);
    toast.success(language === "en" ? "Thank you for rating this tool!" : "شكرًا لك على تقييم هذه الأداة!");
  };

  // Format File Size
  const formatBytes = (bytes?: number) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Compression Saving Ratio
  const getCompressionRatio = () => {
    if (!successMetrics?.originalSize || !successMetrics?.outputSize) return null;
    const diff = successMetrics.originalSize - successMetrics.outputSize;
    if (diff <= 0) return null;
    const ratio = (diff / successMetrics.originalSize) * 100;
    return `${Math.round(ratio)}%`;
  };

  const compressionRatio = getCompressionRatio();

  return (
    <div className={cn("w-full flex flex-col gap-8 max-w-4xl mx-auto select-none", className)}>
      {/* Confetti Rain Overlay (Respect reduced motion) */}
      {!prefersReducedMotion && <CanvasConfetti active={true} duration={4000} />}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Main Success Content Card */}
        <div className="md:col-span-7 flex flex-col items-center text-center md:items-start md:text-left gap-6">
          <ScaleIn className="flex justify-center md:justify-start w-full">
            <div className="relative">
              {/* Outer glowing ripple ring */}
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500/10 scale-125 animate-ping opacity-60" />
              <div className="absolute inset-0 rounded-full border border-emerald-500/20 scale-150 animate-pulse opacity-40" />
              <div className="w-20 h-20 bg-emerald-500/10 text-emerald-500 rounded-3xl border border-emerald-500/20 flex items-center justify-center shadow-lg shadow-emerald-500/5">
                <CheckCircle2 size={40} className="animate-scale-in" />
              </div>
            </div>
          </ScaleIn>

          <SlideUp delay={0.1} className="w-full space-y-2">
            <span className="text-[10px] font-bold font-mono bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full uppercase tracking-widest">
              Success
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight leading-tight">
              {t.success.title}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-md mx-auto md:mx-0">
              {language === "en"
                ? "Your operation completed securely on-device. No data was leaked or sent to the cloud."
                : "اكتملت العملية بأمان على جهازك. لم يتم تسريب أي بيانات أو إرسالها إلى السحابة."}
            </p>
          </SlideUp>

          {/* Core Action Panel */}
          <SlideUp delay={0.15} className="flex flex-wrap items-center justify-center md:justify-start gap-3 w-full">
            <button
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold bg-linear-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/10 hover:shadow-lg hover:scale-[1.01] active:scale-98 transition-all cursor-pointer"
            >
              <Download size={14} />
              {t.common.download}
            </button>

            <button
              onClick={handleCopyResults}
              className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold border border-border bg-card/60 backdrop-blur-xs text-foreground hover:bg-muted/80 transition-all cursor-pointer"
            >
              <Copy size={14} />
              {copied ? t.common.copied : t.common.copy}
            </button>

            <button
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold border border-border bg-card/60 backdrop-blur-xs text-foreground hover:bg-muted/80 transition-all cursor-pointer"
            >
              <Share2 size={14} />
              {t.common.share}
            </button>

            <button
              onClick={onReset || dismiss}
              className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            >
              <span>{t.success.convertAnother}</span>
              <ArrowRight size={14} />
            </button>
          </SlideUp>

          {/* Gamified Gamification Badge Block */}
          <SlideUp delay={0.2} className="w-full">
            <div className="glass-card p-4 rounded-2xl border border-border/80 bg-linear-to-r from-amber-500/5 to-yellow-500/5 flex items-center gap-4 text-left">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <Trophy size={20} />
              </div>
              <div className="min-w-0">
                <span className="text-[9px] font-bold text-amber-500 uppercase tracking-widest block">Achievement Unlocked!</span>
                <span className="text-xs font-medium text-foreground block truncate">
                  {t.gamification.achievements[0]}
                </span>
              </div>
            </div>
          </SlideUp>
        </div>

        {/* Operational Statistics Column */}
        <div className="md:col-span-5 space-y-6 w-full">
          <SlideUp delay={0.2} className="space-y-4">
            <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest text-left">
              Performance Statistics
            </h4>
            <div className="glass-card p-5 rounded-3xl border border-border/80 bg-card/25 backdrop-blur-md flex flex-col gap-4 text-left">
              
              {/* Execution Speed */}
              <div className="flex items-center justify-between py-2 border-b border-border/40">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-xs font-medium text-muted-foreground">{t.success.timeLabel}</span>
                </div>
                <span className="text-xs font-bold text-foreground font-mono">
                  {((successMetrics?.timeMs || 1000) / 1000).toFixed(2)}s
                </span>
              </div>

              {/* Saved Disk Space / Ratio */}
              {compressionRatio && (
                <div className="flex items-center justify-between py-2 border-b border-border/40">
                  <div className="flex items-center gap-2.5">
                    <HardDrive className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="text-xs font-medium text-muted-foreground">{t.success.savingLabel}</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-500 font-mono flex items-center gap-1">
                    <Sparkles size={12} className="animate-pulse" />
                    {compressionRatio} ({formatBytes((successMetrics?.originalSize || 0) - (successMetrics?.outputSize || 0))})
                  </span>
                </div>
              )}

              {/* Output File Size */}
              {successMetrics?.outputSize && (
                <div className="flex items-center justify-between py-2 border-b border-border/40">
                  <div className="flex items-center gap-2.5">
                    <HardDrive className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-xs font-medium text-muted-foreground">Output File Size</span>
                  </div>
                  <span className="text-xs font-bold text-foreground font-mono">
                    {formatBytes(successMetrics.outputSize)}
                  </span>
                </div>
              )}

              {/* AI Token count / parameter logs */}
              {(successMetrics?.tokensUsed || successMetrics?.charsProcessed) && (
                <div className="flex items-center justify-between py-2 border-b border-border/40">
                  <div className="flex items-center gap-2.5">
                    <Cpu className="w-4 h-4 text-purple-500 shrink-0" />
                    <span className="text-xs font-medium text-muted-foreground">AI Output Parameters</span>
                  </div>
                  <span className="text-xs font-bold text-foreground font-mono">
                    {successMetrics?.tokensUsed ? `${successMetrics.tokensUsed} tokens` : `${successMetrics?.charsProcessed} chars`}
                  </span>
                </div>
              )}

              {/* Local sandbox execution index */}
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2.5">
                  <Cpu className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-xs font-medium text-muted-foreground">{t.success.creditsLabel}</span>
                </div>
                <span className="text-xs font-bold text-muted-foreground font-mono">
                  {successMetrics?.creditsConsumed || 0} credits
                </span>
              </div>

            </div>
          </SlideUp>

          {/* Five-Star Rating Widgets */}
          <SlideUp delay={0.25} className="space-y-3">
            <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest text-left">
              {t.common.rate}
            </h4>
            <div className="glass-card p-4 rounded-2xl border border-border/80 bg-card/25 backdrop-blur-xs flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((stars) => {
                const isSelected = rating !== null && stars <= rating;
                const isHovered = hoverRating !== null && stars <= hoverRating;

                return (
                  <button
                    key={stars}
                    onClick={() => handleRate(stars)}
                    onMouseEnter={() => setHoverRating(stars)}
                    onMouseLeave={() => setHoverRating(null)}
                    className="p-1 cursor-pointer transition-all hover:scale-115 active:scale-95"
                    aria-label={`Rate ${stars} stars`}
                  >
                    <Star
                      size={24}
                      className={cn(
                        "transition-colors",
                        isSelected || isHovered
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/30"
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </SlideUp>
        </div>
      </div>

      {/* Suggested next tools list */}
      <SlideUp delay={0.35} className="space-y-4 pt-4 border-t border-border/40">
        <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest text-center">
          {t.success.recommendedHeader}
        </h4>
        <ExperienceRecommendations limit={2} />
      </SlideUp>
    </div>
  );
}

export default ExperienceSuccess;
