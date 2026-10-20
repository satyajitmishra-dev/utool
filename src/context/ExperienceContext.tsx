// src/context/ExperienceContext.tsx

"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { LanguageCode, LOCALES, LocaleTranslation } from "@/utils/locales";
import { clientTelemetry } from "@/lib/observability/client";

export type ExperienceState =
  | "idle"
  | "loading"
  | "processing"
  | "success"
  | "error"
  | "empty"
  | "offline"
  | "slow-network"
  | "timeout";

export type ErrorCategory =
  | "validation-error"
  | "user-error"
  | "network-error"
  | "timeout"
  | "api-error"
  | "ai-failure"
  | "browser-unsupported"
  | "permission-error"
  | "memory-limit"
  | "storage-full"
  | "file-too-large"
  | "corrupted-file"
  | "quota-reached"
  | "upgrade-required"
  | "server-error"
  | "unknown-error";

export type EmptyPreset = "no-history" | "no-favorites" | "no-search" | "no-uploads";

export interface SuccessMetrics {
  timeMs: number;
  originalSize?: number;
  outputSize?: number;
  creditsConsumed?: number;
  tokensUsed?: number;
  charsProcessed?: number;
  linesProcessed?: number;
  customStats?: { label: string; value: string }[];
}

export interface ErrorInfo {
  category: ErrorCategory;
  message?: string;
  details?: string;
  onRetry?: () => void;
  code?: string;
  attemptsLeft?: number;
}

export interface EmptyConfig {
  preset: EmptyPreset;
  title?: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  sampleFiles?: { name: string; url: string }[];
}

interface DraftSession {
  slug: string;
  data: any;
  timestamp: number;
}

interface ExperienceContextType {
  state: ExperienceState;
  progressPercent: number;
  activeStage: string;
  stages: string[];
  successMetrics: SuccessMetrics | null;
  errorInfo: ErrorInfo | null;
  emptyConfig: EmptyConfig | null;
  language: LanguageCode;
  t: LocaleTranslation;
  draft: DraftSession | null;
  connectionQuality: "excellent" | "good" | "slow" | "very-slow" | "offline";
  lastOnline: Date | null;

  setLanguage: (lang: LanguageCode) => void;
  loading: (stage?: string) => void;
  processing: (stages: string[], activeStage: string, progress?: number) => void;
  progress: (percent: number, stage?: string) => void;
  success: (metrics: SuccessMetrics, onReset?: () => void) => void;
  error: (category: ErrorCategory, options?: { details?: string; message?: string; onRetry?: () => void; code?: string }) => void;
  empty: (preset: EmptyPreset, options?: Partial<EmptyConfig>) => void;
  dismiss: () => void;

  saveDraft: (slug: string, data: any) => void;
  restoreDraft: (slug: string) => any | null;
  discardDraft: (slug: string) => void;
  hasDraft: (slug: string) => boolean;
}

const ExperienceContext = createContext<ExperienceContextType | undefined>(undefined);

export function ExperienceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ExperienceState>("idle");
  const [progressPercent, setProgressPercent] = useState(0);
  const [activeStage, setActiveStage] = useState("");
  const [stages, setStages] = useState<string[]>([]);
  const [successMetrics, setSuccessMetrics] = useState<SuccessMetrics | null>(null);
  const [errorInfo, setErrorInfo] = useState<ErrorInfo | null>(null);
  const [emptyConfig, setEmptyConfig] = useState<EmptyConfig | null>(null);
  const [language, setLanguageState] = useState<LanguageCode>("en");
  const [draft, setDraft] = useState<DraftSession | null>(null);
  const [lastOnline, setLastOnline] = useState<Date | null>(null);
  const [connectionQuality, setConnectionQuality] = useState<"excellent" | "good" | "slow" | "very-slow" | "offline">("excellent");

  // Keep references to retry timers
  const retryAttemptsRef = useRef(0);
  const maxRetryAttempts = 3;
  const backoffDelays = [1000, 2000, 5000]; // 1s, 2s, 5s

  const t = LOCALES[language];

  // Set HTML page direction based on locale
  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    if (typeof document !== "undefined") {
      document.documentElement.dir = LOCALES[lang].dir;
      document.documentElement.lang = lang;
    }
  };

  // Monitor connection quality and online status
  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateConnectionInfo = () => {
      const isOnline = navigator.onLine;
      if (!isOnline) {
        setConnectionQuality("offline");
        setState("offline");
        return;
      }

      setLastOnline(new Date());
      if (state === "offline") {
        setState("idle");
        toast.success(language === "en" ? "Internet Connection Restored! Resuming..." : "تم استعادة الاتصال بالإنترنت! جاري الاستئناف...");
        // Auto trigger retry if connection drops and restores
        if (errorInfo?.onRetry) {
          errorInfo.onRetry();
        }
      }

      // Check Network connection API when available
      const conn = (navigator as any).connection;
      if (conn) {
        const type = conn.effectiveType;
        if (type === "4g" && conn.rtt < 100) {
          setConnectionQuality("excellent");
        } else if (type === "4g") {
          setConnectionQuality("good");
        } else if (type === "3g") {
          setConnectionQuality("slow");
          toast.warning(language === "en" ? "Slow connection detected. Adjusting UI." : "تم الكشف عن اتصال بطيء. جاري تكييف الواجهة.");
        } else {
          setConnectionQuality("very-slow");
          setState("slow-network");
        }
      } else {
        setConnectionQuality("good");
      }
    };

    window.addEventListener("online", updateConnectionInfo);
    window.addEventListener("offline", updateConnectionInfo);

    // Initial check
    updateConnectionInfo();

    return () => {
      window.removeEventListener("online", updateConnectionInfo);
      window.removeEventListener("offline", updateConnectionInfo);
    };
  }, [state, errorInfo, language]);

  // Tab active visibility monitoring
  useEffect(() => {
    if (typeof document === "undefined") return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Automatically check quality and restore if active
        if (state === "slow-network" || state === "timeout") {
          toast.info(language === "en" ? "Workspace active again. Checking process queue..." : "بيئة العمل نشطة مجدداً. جاري فحص طابور العمليات...");
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [state, language]);

  // API State Helpers
  const loading = (stage?: string) => {
    setState("loading");
    setActiveStage(stage || "");
    setProgressPercent(0);
    setStages([]);
  };

  const processing = (stagesList: string[], stage: string, progressVal?: number) => {
    setState("processing");
    setStages(stagesList);
    setActiveStage(stage);
    if (progressVal !== undefined) setProgressPercent(progressVal);
  };

  const progress = (percent: number, stage?: string) => {
    setProgressPercent(percent);
    if (stage) setActiveStage(stage);
  };

  const success = (metrics: SuccessMetrics) => {
    setState("success");
    setSuccessMetrics(metrics);
    // Track successful recoveries
    if (errorInfo) {
      logTelemetryEvent("recovery-success", { attempts: retryAttemptsRef.current });
    }
    retryAttemptsRef.current = 0;
  };

  const error = (
    category: ErrorCategory,
    options?: { details?: string; message?: string; onRetry?: () => void; code?: string }
  ) => {
    setState(category === "timeout" ? "timeout" : "error");

    const triggerBackoffRetry = async (retryFunc: () => void) => {
      if (retryAttemptsRef.current < maxRetryAttempts) {
        const delay = backoffDelays[retryAttemptsRef.current];
        retryAttemptsRef.current += 1;
        setErrorInfo({
          category,
          message: options?.message,
          details: options?.details,
          onRetry: options?.onRetry,
          code: options?.code,
          attemptsLeft: maxRetryAttempts - retryAttemptsRef.current,
        });

        toast.info(
          language === "en"
            ? `Retry Attempt ${retryAttemptsRef.current}/${maxRetryAttempts} in ${delay / 1000}s...`
            : `محاولة الإعادة ${retryAttemptsRef.current}/${maxRetryAttempts} خلال ${delay / 1000} ثانية...`
        );

        setTimeout(() => {
          retryFunc();
        }, delay);
      } else {
        toast.error(
          language === "en"
            ? "Auto-retry failed. Please try manual retry."
            : "فشلت محاولة الإعادة التلقائية. يرجى المحاولة يدوياً."
        );
        retryAttemptsRef.current = 0;
        setErrorInfo({
          category,
          message: options?.message,
          details: options?.details,
          onRetry: options?.onRetry,
          code: options?.code,
          attemptsLeft: 0,
        });
      }
    };

    if (options?.onRetry && (category === "network-error" || category === "timeout" || category === "api-error" || category === "ai-failure")) {
      triggerBackoffRetry(options.onRetry);
    } else {
      setErrorInfo({
        category,
        message: options?.message,
        details: options?.details,
        onRetry: options?.onRetry,
        code: options?.code,
        attemptsLeft: 0,
      });
    }

    logTelemetryEvent("error-trigger", { category, code: options?.code });
  };

  const empty = (preset: EmptyPreset, options?: Partial<EmptyConfig>) => {
    setState("empty");
    setEmptyConfig({
      preset,
      title: options?.title,
      description: options?.description,
      action: options?.action,
      sampleFiles: options?.sampleFiles,
    });
  };

  const dismiss = () => {
    setState("idle");
    setSuccessMetrics(null);
    setErrorInfo(null);
    setEmptyConfig(null);
  };

  // Draft Caching Operations
  const saveDraft = (slug: string, data: any) => {
    if (typeof window === "undefined") return;
    const session: DraftSession = {
      slug,
      data,
      timestamp: Date.now(),
    };
    localStorage.setItem(`utool_draft_${slug}`, JSON.stringify(session));
    setDraft(session);
  };

  const restoreDraft = (slug: string): any | null => {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem(`utool_draft_${slug}`);
    if (!raw) return null;
    try {
      const parsed: DraftSession = JSON.parse(raw);
      return parsed.data;
    } catch {
      return null;
    }
  };

  const discardDraft = (slug: string) => {
    if (typeof window === "undefined") return;
    localStorage.removeItem(`utool_draft_${slug}`);
    setDraft(null);
  };

  const hasDraft = (slug: string): boolean => {
    if (typeof window === "undefined") return false;
    return !!localStorage.getItem(`utool_draft_${slug}`);
  };

  // Centralized Telemetry Logging Helper
  const logTelemetryEvent = (event: string, payload: any) => {
    if (typeof window === "undefined") return;
    try {
      if (event === "error-trigger") {
        clientTelemetry.reportError({
          category: payload.category || "INTERNAL_ERROR",
          message: payload.code ? `Error Code: ${payload.code}` : "Experience error triggered",
          safeDetails: payload,
        });
      } else {
        clientTelemetry.trackEvent("tool_operation_completed", { event, ...payload });
      }
    } catch {
      // ignore
    }
  };

  return (
    <ExperienceContext.Provider
      value={{
        state,
        progressPercent,
        activeStage,
        stages,
        successMetrics,
        errorInfo,
        emptyConfig,
        language,
        t,
        draft,
        connectionQuality,
        lastOnline,
        setLanguage,
        loading,
        processing,
        progress,
        success,
        error,
        empty,
        dismiss,
        saveDraft,
        restoreDraft,
        discardDraft,
        hasDraft,
      }}
    >
      {children}
    </ExperienceContext.Provider>
  );
}

export function useExperience() {
  const context = useContext(ExperienceContext);
  if (context === undefined) {
    throw new Error("useExperience must be used within an ExperienceProvider");
  }
  return context;
}
