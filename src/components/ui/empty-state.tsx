// src/components/ui/empty-state.tsx

"use client";

import React from "react";
import { cn } from "@/utils/cn";
import { SearchX, FolderOpen, Bookmark, UploadCloud, Info, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useExperience } from "@/context/ExperienceContext";

export type EmptyPreset = "no-history" | "no-favorites" | "no-search" | "no-uploads";

interface EmptyStateProps {
  preset?: EmptyPreset;
  title?: string;
  description?: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  sampleFiles?: { name: string; url: string }[];
  className?: string;
}

export function EmptyState({
  preset = "no-search",
  title: customTitle,
  description: customDesc,
  action,
  sampleFiles,
  className,
}: EmptyStateProps) {
  const { t, language } = useExperience();

  // Resolve Icons based on preset
  const getIcon = () => {
    switch (preset) {
      case "no-history":
        return <FolderOpen className="h-8 w-8 text-primary" />;
      case "no-favorites":
        return <Bookmark className="h-8 w-8 text-amber-500" />;
      case "no-uploads":
        return <UploadCloud className="h-8 w-8 text-indigo-500" />;
      case "no-search":
      default:
        return <SearchX className="h-8 w-8 text-muted-foreground" />;
    }
  };

  // Fetch translations or custom overrides
  const resolved = t.empty[preset] || t.empty["no-search"];
  const title = customTitle || resolved.title;
  const description = customDesc || resolved.description;
  const actionLabel = action?.label || resolved.actionLabel;
  const tip = resolved.tip;

  const handleSampleClick = (fileName: string) => {
    toast.info(
      language === "en"
        ? `Loaded mock sample file: ${fileName}`
        : `تم تحميل ملف العينة الوهمي: ${fileName}`
    );
  };

  // Mock list of samples if upload dropzone is empty
  const defaultSamples = [
    { name: "sample_invoice.pdf" },
    { name: "profile_avatar.png" },
    { name: "dataset_records.csv" },
  ];

  const activeSamples = sampleFiles || defaultSamples;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-12 px-4 text-center max-w-xl mx-auto select-none animate-fade-in",
        language === "ar" ? "rtl" : "ltr",
        className
      )}
    >
      {/* Icon Frame */}
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-card border border-border/80 shadow-xs mb-5 animate-float-sm">
        {getIcon()}
      </div>

      {/* Message Title & Subtitle */}
      <h3 className="text-xl font-extrabold text-foreground tracking-tight">{title}</h3>
      <p className="mt-2 text-xs text-muted-foreground max-w-sm leading-relaxed">
        {description}
      </p>

      {/* Primary Call to Action Button */}
      {action && (
        <div className="mt-6">
          {action.href ? (
            <a href={action.href}>
              <Button
                variant="outline"
                size="md"
                className="rounded-full px-6 font-bold shadow-xs transition-all hover:scale-[1.01]"
              >
                {actionLabel}
              </Button>
            </a>
          ) : (
            <Button
              variant="outline"
              size="md"
              onClick={action.onClick}
              className="rounded-full px-6 font-bold shadow-xs transition-all hover:scale-[1.01]"
            >
              {actionLabel}
            </Button>
          )}
        </div>
      )}

      {/* Extra Interactive Section: Sample drag-and-drop placeholders */}
      {preset === "no-uploads" && (
        <div className="mt-6 w-full space-y-3">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block text-center">
            {language === "en" ? "Or Try with Sample Templates" : "أو جرب استخدام الملفات النموذجية"}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {activeSamples.map((file, idx) => (
              <button
                key={idx}
                onClick={() => handleSampleClick(file.name)}
                className="text-[10px] font-semibold font-mono bg-muted/60 border border-border/40 hover:border-primary/40 text-foreground px-3 py-1.5 rounded-lg transition-all hover:scale-102"
              >
                📄 {file.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Gamification Educational Tips Box */}
      {tip && (
        <div className="mt-8 border-t border-border/40 pt-5 w-full flex items-start gap-2.5 text-left text-[11px] text-muted-foreground leading-normal max-w-sm bg-muted/20 p-3.5 rounded-xl border border-border/60">
          <Info size={14} className="text-primary shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-foreground block mb-0.5">
              {language === "en" ? "Did You Know?" : "هل تعلم؟"}
            </span>
            {tip}
          </div>
        </div>
      )}
    </div>
  );
}

// Import toast safely
import { toast } from "sonner";
export default EmptyState;
