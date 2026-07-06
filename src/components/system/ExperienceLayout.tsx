// src/components/system/ExperienceLayout.tsx

"use client";

import React, { useEffect, useState } from "react";
import { STATE_CONFIGS, ExperienceState } from "./ExperienceConfig";
import { ExperienceTheme } from "./ExperienceTheme";
import { ExperienceIllustration } from "./ExperienceIllustration";
import { ExperienceActions } from "./ExperienceActions";
import { ExperienceSearch } from "./ExperienceSearch";
import { ExperienceRecommendations } from "./ExperienceRecommendations";
import { ExperienceRecentTools } from "./ExperienceRecentTools";
import { ExperienceHistory } from "./ExperienceHistory";
import { ExperienceFacts } from "./ExperienceFacts";
import { ExperienceTips } from "./ExperienceTips";
import { ExperienceProgress } from "./ExperienceProgress";
import { ExperienceStatus } from "./ExperienceStatus";
import { ExperienceRetry } from "./ExperienceRetry";
import { ExperienceGame } from "./ExperienceGame";
import { ExperienceFeedback } from "./ExperienceFeedback";
import { ExperienceFooter } from "./ExperienceFooter";
import { ExperienceAnalytics } from "./ExperienceAnalytics";
import { CanvasConfetti, useKonamiCode, SlideUp, ScaleIn } from "./ExperienceAnimation";
import { siteConfig } from "@/config/site";
import { useExperience } from "@/context/ExperienceContext";
import { ChevronDown, ChevronUp, Languages, Wifi, Info } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/utils/cn";

export interface ExperienceLayoutProps {
  state: ExperienceState;
  onRetry?: () => void | Promise<void>;
  error?: Error & { digest?: string };
  reset?: () => void;
  className?: string;
}

export function ExperienceLayout({
  state: initialState,
  onRetry,
  error,
  reset,
  className,
}: ExperienceLayoutProps) {
  const {
    state: contextState,
    language,
    setLanguage,
    t,
    connectionQuality,
    dismiss,
  } = useExperience();

  // Map ContextState to ConfigState key
  const getMappedState = (): ExperienceState => {
    if (contextState === "idle") return initialState;
    if (contextState === "error") return "500";
    if (contextState === "success") return "success";
    if (contextState === "loading" || contextState === "processing") return "loading";
    if (contextState === "empty") return "coming-soon";
    return contextState as ExperienceState; // offline, slow-network, timeout match 1:1
  };

  const activeState = getMappedState();
  const config = STATE_CONFIGS[activeState] || STATE_CONFIGS["404"];

  const [mounted, setMounted] = useState(false);
  const [konamiUnlocked, setKonamiUnlocked] = useState(false);
  const [devLogsOpen, setDevLogsOpen] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);

  // 1. Avoid Hydration Mismatch
  useEffect(() => {
    setMounted(true);
    if (typeof document !== "undefined") {
      document.title = `${config.title} ${config.subtitle ? `— ${config.subtitle}` : ""} | ${siteConfig.name}`;
      document.documentElement.dir = t.dir;
    }
  }, [config, t.dir]);

  // Dynamic gamified rotating tips timer
  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % t.gamification.tips.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [t.gamification.tips.length]);

  // 2. Setup Konami Code listener for secret easter egg
  useKonamiCode(() => {
    setKonamiUnlocked(true);
    if (typeof window !== "undefined") {
      (window as any).__KONAMI_UNLOCKED__ = true;
      (window as any).__UTOOL_KONAMI__ = true;
    }
    toast.success("🎮 SECRET CHEAT UNLOCKED! Enjoy the confetti rain!", { duration: 5000 });
  });

  if (!mounted) {
    return (
      <div className="min-h-screen w-full bg-background flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const handleRetryTrigger = onRetry || reset;
  const activeTip = activeState === "offline" 
    ? t.gamification.offlineFacts[tipIndex % t.gamification.offlineFacts.length]
    : t.gamification.tips[tipIndex];

  return (
    <ExperienceTheme variant={config.gradientVariant} className={cn(t.dir === "rtl" && "rtl", className)}>
      {/* Canvas Confetti overlay for Konami code */}
      <CanvasConfetti active={konamiUnlocked} duration={5000} />

      {/* Top Header navbar branding */}
      <header className="w-full max-w-7xl mx-auto px-6 py-4 flex items-center justify-between z-20">
        <a href="/" className="flex items-center gap-2">
          <span className="text-xl font-extrabold tracking-tighter text-foreground bg-linear-to-r from-primary to-secondary bg-clip-text text-transparent">
            {siteConfig.name}
          </span>
          <span className="text-[10px] font-bold font-mono bg-primary/10 text-primary px-2 py-0.5 rounded-full select-none">
            v1.6.0
          </span>
        </a>

        {/* Global Controls Panel: Language Toggle + Network Indicator */}
        <div className="flex items-center gap-3">
          {/* Network status Indicator */}
          <div
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-bold select-none",
              connectionQuality === "offline"
                ? "border-red-500/10 bg-red-500/5 text-red-500"
                : connectionQuality === "slow" || connectionQuality === "very-slow"
                ? "border-yellow-500/10 bg-yellow-500/5 text-yellow-600"
                : "border-emerald-500/10 bg-emerald-500/5 text-emerald-500"
            )}
          >
            <Wifi size={11} className={cn(connectionQuality === "offline" && "animate-pulse")} />
            <span className="capitalize">{connectionQuality}</span>
          </div>

          {/* Language selector toggle */}
          <button
            onClick={() => setLanguage(language === "en" ? "ar" : "en")}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-border bg-card hover:bg-muted text-[10px] font-bold text-foreground cursor-pointer transition-colors"
          >
            <Languages size={12} />
            <span>{language === "en" ? "العربية (RTL)" : "English (LTR)"}</span>
          </button>
        </div>
      </header>

      {/* Responsive Grid layout */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start z-10">
        
        {/* LEFT COLUMN: Illustration + Main info (occupies 7 columns on desktop) */}
        <section className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left gap-6 lg:pr-8">
          
          <ScaleIn className="w-full flex justify-center lg:justify-start">
            <ExperienceIllustration
              variant={config.illustrationVariant}
              className="max-w-xs md:max-w-md w-full drop-shadow-2xl animate-float"
            />
          </ScaleIn>

          <SlideUp delay={0.1} className="w-full flex flex-col gap-2">
            <span className="text-sm font-bold text-primary uppercase tracking-widest leading-none">
              {config.subtitle || "Workspace Status Alert"}
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold text-foreground tracking-tight leading-tight">
              {t.errors[activeState]?.title || config.title}
            </h1>
            <p className="mt-2 text-sm md:text-base text-muted-foreground max-w-lg mx-auto lg:mx-0 leading-relaxed">
              {t.errors[activeState]?.description || config.description}
            </p>
          </SlideUp>

          {/* Action buttons (Retry, Surprise Me, Upgrade, Home) */}
          <SlideUp delay={0.2} className="w-full flex justify-center lg:justify-start">
            <ExperienceActions
              actions={config.actions}
              onRetry={handleRetryTrigger}
              errorCode={config.extraConfig?.errorCode}
              state={activeState}
            />
          </SlideUp>

          {/* Gamified Rotating Tips Banner */}
          <SlideUp delay={0.25} className="w-full">
            <div className="glass-card p-4 rounded-2xl border border-border/60 bg-card/20 backdrop-blur-md flex items-start gap-3 text-left w-full max-w-lg mx-auto lg:mx-0">
              <Info size={16} className="text-primary shrink-0 mt-0.5 animate-pulse" />
              <div className="space-y-0.5">
                <span className="text-[9px] font-black text-primary uppercase tracking-widest block">
                  {t.common.tipTitle}
                </span>
                <p className="text-xs text-muted-foreground leading-relaxed animate-fade-in" key={activeTip}>
                  {activeTip}
                </p>
              </div>
            </div>
          </SlideUp>

          {/* Developer details drawer for HTTP 500 crashes */}
          {(activeState === "500" || activeState === "502-503-504" || error) && (
            <SlideUp delay={0.28} className="w-full max-w-lg">
              <div className="border border-border/60 bg-card/40 rounded-2xl overflow-hidden shadow-xs">
                <button
                  onClick={() => setDevLogsOpen(!devLogsOpen)}
                  className="w-full px-5 py-3 text-left flex items-center justify-between text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-1.5">🛠️ {t.common.details}</span>
                  {devLogsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                {devLogsOpen && (
                  <div className="p-4 border-t border-border/40 bg-muted/30 font-mono text-[10px] text-muted-foreground select-text space-y-2 text-left max-h-48 overflow-y-auto animate-slide-up">
                    <span className="font-extrabold text-red-500 block">
                      Digest: {error?.digest || config.extraConfig?.errorCode || "ERR_WORKSPACE_LOG"}
                    </span>
                    <p className="whitespace-pre-wrap leading-relaxed opacity-95">
                      {error?.message || "Internal stacktrace: React component crash during rendering pipeline."}
                    </p>
                    {error?.stack && (
                      <p className="whitespace-pre-wrap leading-relaxed opacity-80 pt-1 border-t border-border/20">
                        {error.stack}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </SlideUp>
          )}

          {/* Universal Tool Search (mobile viewport only) */}
          {config.features.showSearch && (
            <SlideUp delay={0.3} className="w-full lg:hidden">
              <ExperienceSearch />
            </SlideUp>
          )}

          {/* Interactive Loading simulations */}
          {config.features.showProgress && (
            <SlideUp delay={0.32} className="w-full mt-4">
              <ExperienceProgress simulate={activeState === "loading" || activeState === "slow-network"} />
            </SlideUp>
          )}

          {/* Connection Speed meters */}
          {config.features.showStatus && (
            <SlideUp delay={0.32} className="w-full mt-4">
              <ExperienceStatus fileSizeMB={activeState === "file-too-large" ? 65 : 12} />
            </SlideUp>
          )}

          {/* Automatic Retry backoff countdown ring */}
          {config.features.showRetry && (
            <SlideUp delay={0.32} className="w-full mt-4">
              <ExperienceRetry
                onRetry={handleRetryTrigger}
                initialCountdown={config.extraConfig?.countdownSeconds || 10}
              />
            </SlideUp>
          )}

        </section>

        {/* RIGHT COLUMN: Sidebar elements (grid layout on tablets, flex column on desktop/mobile) */}
        <aside className="lg:col-span-5 grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-col gap-6 w-full lg:sticky lg:top-8">
          
          {/* Universal Tool Search (desktop viewport only) */}
          {config.features.showSearch && (
            <SlideUp delay={0.25} className="w-full hidden lg:block">
              <ExperienceSearch />
            </SlideUp>
          )}

          {/* Canvas mini game */}
          {config.features.showGame && (
            <SlideUp delay={0.3} className="w-full">
              <ExperienceGame isOffline={activeState === "offline"} />
            </SlideUp>
          )}

          {/* Tool recommendations */}
          {config.features.showRecommendations && (
            <SlideUp delay={0.35} className="w-full">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 text-left">
                Discover Utilities
              </h4>
              <ExperienceRecommendations limit={4} />
            </SlideUp>
          )}

          {/* Locally viewed tools */}
          {config.features.showRecentTools && (
            <SlideUp delay={0.4} className="w-full">
              <ExperienceRecentTools limit={3} />
            </SlideUp>
          )}

          {/* File processing logs */}
          {config.features.showHistory && (
            <SlideUp delay={0.45} className="w-full">
              <ExperienceHistory isOffline={activeState === "offline"} />
            </SlideUp>
          )}

          {/* Robot Speech + Computer Trivia */}
          {config.features.showFacts && (
            <SlideUp delay={0.5} className="w-full">
              <ExperienceFacts state={activeState} />
            </SlideUp>
          )}

          {/* Hotkey guides & Privacy checklists */}
          {config.features.showTips && (
            <SlideUp delay={0.55} className="w-full">
              <ExperienceTips />
            </SlideUp>
          )}

          {/* Incident Telemetry log visualization */}
          <SlideUp delay={0.6} className="w-full">
            <ExperienceAnalytics state={activeState} />
          </SlideUp>

          {/* Feedback triggers */}
          {config.features.showFeedback && (
            <SlideUp delay={0.65} className="w-full">
              <ExperienceFeedback state={activeState} />
            </SlideUp>
          )}

        </aside>

      </main>

      {/* SaaS footer links */}
      <ExperienceFooter />
    </ExperienceTheme>
  );
}
export default ExperienceLayout;
