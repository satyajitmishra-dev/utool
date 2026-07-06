// src/components/system/ExperienceErrorView.tsx

"use client";

import React, { useEffect, useState } from "react";
import { useExperience } from "@/context/ExperienceContext";
import { ExperienceIllustration } from "./ExperienceIllustration";
import { ArrowLeft, Home, RefreshCw, Crown, LogIn, HeartHandshake, ChevronDown, ChevronUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/utils/cn";
import { toast } from "sonner";

export interface ExperienceErrorViewProps {
  className?: string;
}

export function ExperienceErrorView({ className }: ExperienceErrorViewProps) {
  const router = useRouter();
  const { errorInfo, t, language, dismiss } = useExperience();
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const category = errorInfo?.category || "unknown-error";
  const errorLoc = t.errors[category] || t.errors["unknown-error"];

  // Countdown timer for automatic retry if attempts left
  useEffect(() => {
    if (!errorInfo?.attemptsLeft || errorInfo.attemptsLeft <= 0 || !errorInfo.onRetry) {
      setCountdown(0);
      return;
    }

    setCountdown(5); // 5s retry default
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (errorInfo.onRetry) errorInfo.onRetry();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [errorInfo]);

  // Map illustrations based on error category
  const getIllustrationVariant = () => {
    switch (category) {
      case "validation-error":
        return "damaged-doc";
      case "user-error":
        return "broken-robot";
      case "network-error":
        return "unplugged-robot";
      case "timeout":
        return "expired-hourglass";
      case "api-error":
        return "api-disconnected";
      case "ai-failure":
        return "ai-sleeping";
      case "browser-unsupported":
        return "old-monitor";
      case "permission-error":
      case "upgrade-required":
        return "locked-gate";
      case "memory-limit":
      case "storage-full":
      case "file-too-large":
        return "giant-file";
      case "corrupted-file":
        return "damaged-doc";
      case "server-error":
        return "server-firewall";
      case "unknown-error":
      default:
        return "broken-robot";
    }
  };

  const handleAction = (actionType: string) => {
    switch (actionType) {
      case "retry":
        if (errorInfo?.onRetry) {
          errorInfo.onRetry();
        } else {
          toast.info(language === "en" ? "Reloading window..." : "جاري إعادة تحميل النافذة...");
          if (typeof window !== "undefined") {
            window.location.reload();
          }
        }
        break;
      case "home":
        dismiss();
        router.push("/");
        break;
      case "back":
        dismiss();
        if (typeof window !== "undefined") {
          window.history.back();
        }
        break;
      case "signin":
        router.push("/login");
        break;
      case "upgrade":
        router.push("/pricing");
        break;
      case "support":
        router.push("/support");
        break;
      default:
        dismiss();
        break;
    }
  };

  const renderActionButton = (actionKey: string, isPrimary = true) => {
    let label = t.common.dismiss;
    let icon = null;

    if (actionKey === "retry") {
      label = t.common.retry;
      icon = <RefreshCw size={14} className={cn("animate-spin-slow", countdown > 0 && "animate-spin")} />;
    } else if (actionKey === "home") {
      label = t.common.home;
      icon = <Home size={14} />;
    } else if (actionKey === "back") {
      label = t.common.back;
      icon = <ArrowLeft size={14} />;
    } else if (actionKey === "signin") {
      label = t.common.signin;
      icon = <LogIn size={14} />;
    } else if (actionKey === "upgrade") {
      label = t.common.upgrade;
      icon = <Crown size={14} />;
    } else if (actionKey === "support") {
      label = t.common.support;
      icon = <HeartHandshake size={14} />;
    }

    // Append countdown to primary retry button
    const displayedLabel = actionKey === "retry" && countdown > 0 ? `${label} (${countdown}s)` : label;

    return (
      <button
        key={actionKey}
        onClick={() => handleAction(actionKey)}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold transition-all cursor-pointer",
          isPrimary
            ? "bg-linear-to-r from-red-500 to-rose-600 text-white shadow-md shadow-red-500/10 hover:shadow-lg hover:scale-[1.01] active:scale-98"
            : "border border-border bg-card/60 backdrop-blur-xs text-foreground hover:bg-muted/80"
        )}
      >
        {icon}
        <span>{displayedLabel}</span>
      </button>
    );
  };

  return (
    <div className={cn("w-full max-w-2xl mx-auto flex flex-col gap-6 text-center select-none animate-fade-in", language === "ar" && "rtl", className)}>
      <div className="glass-card p-6 md:p-8 rounded-3xl border border-red-500/15 bg-card/45 backdrop-blur-md shadow-xl flex flex-col items-center gap-6">
        
        {/* Animated illustration variant */}
        <div className="w-full flex justify-center">
          <ExperienceIllustration
            variant={getIllustrationVariant()}
            className="max-w-[200px] w-full drop-shadow-md"
          />
        </div>

        {/* Title and details */}
        <div className="space-y-2 text-center">
          <span className="text-[9px] font-extrabold font-mono bg-red-500/10 text-red-500 px-3 py-1 rounded-full uppercase tracking-wider">
            {category.replace(/-/g, " ")}
          </span>
          <h2 className="text-2xl font-black text-foreground tracking-tight pt-1">
            {errorLoc.title}
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed max-w-md mx-auto">
            {errorInfo?.message || errorLoc.description}
          </p>
        </div>

        {/* Smart recovery suggestions checklist */}
        {errorLoc.suggestions && errorLoc.suggestions.length > 0 && (
          <div className="w-full max-w-sm text-left bg-muted/20 border border-border/40 rounded-2xl p-4 space-y-2">
            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest block text-center border-b border-border/20 pb-1.5 mb-1.5">
              {language === "en" ? "Suggested Recovery Steps" : "خطوات الاستعادة المقترحة"}
            </span>
            {errorLoc.suggestions.map((sug, idx) => (
              <div key={idx} className="flex items-start gap-2 text-[11px] text-muted-foreground leading-normal">
                <span className="text-red-500 shrink-0">▸</span>
                <span>{sug}</span>
              </div>
            ))}
          </div>
        )}

        {/* Expanded Tech Log Toggle */}
        {(errorInfo?.details || errorInfo?.code) && (
          <div className="w-full max-w-sm border-t border-border/30 pt-3">
            <button
              onClick={() => setDetailsExpanded(!detailsExpanded)}
              className="text-[10px] font-bold text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
            >
              <span>{t.common.details}</span>
              {detailsExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {detailsExpanded && (
              <div className="mt-3 text-left bg-muted/70 border border-border/60 rounded-xl p-3.5 max-h-32 overflow-y-auto font-mono text-[9px] text-muted-foreground select-text animate-slide-up">
                <span className="font-extrabold text-red-500 block mb-1">
                  Code: {errorInfo.code || "ERR_WORKSPACE_FAULT"}
                </span>
                <span className="block opacity-90 whitespace-pre-wrap">{errorInfo.details}</span>
              </div>
            )}
          </div>
        )}

        {/* Main Action buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 w-full border-t border-border/30 pt-4">
          {renderActionButton(errorLoc.primaryAction, true)}
          {errorLoc.secondaryAction && renderActionButton(errorLoc.secondaryAction, false)}
        </div>

      </div>
    </div>
  );
}

export default ExperienceErrorView;
