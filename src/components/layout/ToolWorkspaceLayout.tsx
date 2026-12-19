// src/components/layout/ToolWorkspaceLayout.tsx

"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Home,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Layers,
  Cpu,
  Zap,
  Lock,
  AlertTriangle,
  BookOpen,
  LifeBuoy,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  MessageSquare
} from "lucide-react";
import { RegistryTool } from "@/types/tool-registry";
import { AdSlot } from "@/components/ads/AdSlot";
import { AdPlacement } from "@/components/ads/AdPlacement";
import { FaqAccordion } from "@/components/ui/faq-accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useExperience } from "@/context/ExperienceContext";
import { SkeletonTool } from "@/components/ui/skeleton";
import { ExperienceProgressPipeline } from "@/components/system/ExperienceProgressPipeline";
import { ExperienceSuccess } from "@/components/system/ExperienceSuccess";
import { ExperienceErrorView } from "@/components/system/ExperienceErrorView";
import { EmptyState } from "@/components/ui/empty-state";
import { ToolReviewsSection } from "@/components/support/tool-reviews-section";
import { ToolEducationalSections } from "@/components/tools/ToolEducationalSections";
import { getEnrichedToolContent } from "@/lib/tools/tool-content";
import { toast } from "sonner";

interface ToolWorkspaceLayoutProps {
  tool: RegistryTool;
  children: React.ReactNode; // The fluid main content
  leftSidebar?: React.ReactNode; // Optional left sidebar
  rightSidebar?: React.ReactNode; // Optional right sidebar / inspector
  allTools?: RegistryTool[];
}

export function ToolWorkspaceLayout({
  tool,
  children,
  leftSidebar,
  rightSidebar,
  allTools = []
}: ToolWorkspaceLayoutProps) {
  const { state, dismiss, emptyConfig, hasDraft, restoreDraft, discardDraft, language } = useExperience();

  // Check and restore draft session references
  useEffect(() => {
    if (hasDraft(tool.slug)) {
      toast.message(
        language === "en" ? "Restore previous session?" : "هل تريد استعادة الجلسة السابقة؟",
        {
          description: language === "en"
            ? "We found unfinished text or files for this tool."
            : "لقد وجدنا نصاً أو ملفات غير مكتملة لهذه الأداة.",
          action: {
            label: language === "en" ? "Restore" : "استعادة",
            onClick: () => {
              const restoredData = restoreDraft(tool.slug);
              if (restoredData) {
                // Dispatch custom event that specific tools can listen to
                const event = new CustomEvent(`utool_restore_${tool.slug}`, { detail: restoredData });
                window.dispatchEvent(event);
                toast.success(language === "en" ? "Session restored!" : "تم استعادة الجلسة!");
              }
            },
          },
          cancel: {
            label: language === "en" ? "Discard" : "تجاهل",
            onClick: () => {
              discardDraft(tool.slug);
              toast.info(language === "en" ? "Session discarded." : "تم تجاهل الجلسة.");
            },
          },
          duration: 10000,
        }
      );
    }
  }, [tool.slug]);

  // Left Sidebar state (resizable & collapsible)
  const [isLeftCollapsed, setIsLeftCollapsed] = useState(false);
  const [leftWidth, setLeftWidth] = useState(300);
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Floating Elements Manager state (detects if support widget or cookie banner is present)
  const [hasFloatingWidget, setHasFloatingWidget] = useState(false);

  // Read sidebar state from localStorage on load
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedCollapsed = localStorage.getItem(`utool_sidebar_collapsed_${tool.slug}`);
      const savedWidth = localStorage.getItem(`utool_sidebar_width_${tool.slug}`);
      if (savedCollapsed) setIsLeftCollapsed(savedCollapsed === "true");
      if (savedWidth) setLeftWidth(parseInt(savedWidth, 10));

      // Monitor support widget presence
      const checkFloatingWidgets = () => {
        const supportBtn = document.querySelector(".fixed.bottom-8.right-8");
        setHasFloatingWidget(!!supportBtn);
      };
      
      checkFloatingWidgets();
      const interval = setInterval(checkFloatingWidgets, 2000);
      return () => clearInterval(interval);
    }
  }, [tool.slug]);

  // Sidebar drag resizer handlers
  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    document.addEventListener("mousemove", resize);
    document.addEventListener("mouseup", stopResizing);
  };

  const resize = (e: MouseEvent) => {
    if (sidebarRef.current) {
      const newWidth = e.clientX - sidebarRef.current.getBoundingClientRect().left;
      if (newWidth >= 220 && newWidth <= 420) {
        setLeftWidth(newWidth);
        localStorage.setItem(`utool_sidebar_width_${tool.slug}`, String(newWidth));
      }
    }
  };

  const stopResizing = () => {
    setIsResizing(false);
    document.removeEventListener("mousemove", resize);
    document.removeEventListener("mouseup", stopResizing);
  };

  const toggleLeftSidebar = () => {
    const nextState = !isLeftCollapsed;
    setIsLeftCollapsed(nextState);
    localStorage.setItem(`utool_sidebar_collapsed_${tool.slug}`, String(nextState));
  };

  // Compute enriched content & accurate processing mode
  const enriched = getEnrichedToolContent(tool);

  return (
    <div
      className={`min-h-screen bg-background text-foreground font-sans selection:bg-primary/20 selection:text-foreground w-full flex flex-col ${
        hasFloatingWidget ? "pb-24" : "pb-12"
      }`}
    >
      {/* Outer fluid page container (Desktop first, Ultrawide optimized, max-width: 1700px) */}
      <div className="w-full max-w-[1700px] mx-auto px-6 py-6 md:px-10 md:py-8 flex-1 flex flex-col space-y-8">
        
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider flex-wrap">
          <Link href="/" className="hover:text-foreground flex items-center gap-1 transition-colors">
            <Home className="h-3.5 w-3.5" /> Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/tools" className="hover:text-foreground transition-colors">Tools</Link>
          {tool.parentToolSlug && (
            <>
              <ChevronRight className="h-3 w-3" />
              <Link href={`/tools/${tool.parentToolSlug}`} className="hover:text-foreground transition-colors capitalize">
                {tool.parentToolSlug.replace(/-/g, ' ')}
              </Link>
            </>
          )}
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-bold">{tool.name}</span>
        </nav>

        {/* Hero Header Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="primary" className="inline-flex items-center gap-1 bg-purple-50 text-purple-600 border border-purple-100 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900/40">
                <Sparkles className="h-3 w-3" /> Free Tool
              </Badge>
              <Badge variant="success" className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40">
                <ShieldCheck className="h-3 w-3" /> {enriched.processingBadge}
              </Badge>
              {tool.intentContext && (
                <Badge variant="outline" className="inline-flex items-center gap-1 bg-blue-50 text-blue-600 border border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/40">
                  <Layers className="h-3 w-3" /> {tool.intentContext}
                </Badge>
              )}
            </div>
            
            <h1 className="text-3xl md:text-4xl font-black tracking-tight text-foreground leading-tight">
              {tool.seoMeta?.h1 || tool.name}
            </h1>
            
            <p className="text-sm text-muted-foreground leading-relaxed max-w-4xl">
              {enriched.intro}
            </p>
          </div>

          {/* Processing Info Side-card */}
          <div className="lg:col-span-4 border border-border rounded-3xl p-5 bg-card/60 space-y-3.5 shadow-sm">
            <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
              <Zap className="h-4.5 w-4.5 text-primary" /> How Processing Works
            </h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  {enriched.processingMode === "local" ? (
                    <><strong>Local browser execution:</strong> Files stay on your device.</>
                  ) : enriched.processingMode === "server" ? (
                    <><strong>Server-assisted API:</strong> Transmitted over HTTPS to compute results.</>
                  ) : (
                    <><strong>Hybrid processing:</strong> Local by default, cloud API for AI features.</>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2 text-xs text-muted-foreground">
                <Cpu className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong>No installation:</strong> Works in modern desktop &amp; mobile browsers.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Unified Operational Workspace Wrapper */}
        <div className="w-full flex-grow flex flex-col items-stretch">
          
          {/* Main Grid: Collapsible left sidebar + Fluid workspace + Sticky right panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch w-full relative">
            
            {/* 1. Left Sidebar (Optional, collapsible & resizable) */}
            {leftSidebar && (
              <div
                ref={sidebarRef}
                style={{ width: isLeftCollapsed ? 0 : leftWidth }}
                className={`hidden lg:flex flex-col relative shrink-0 transition-all duration-200 ${
                  isLeftCollapsed ? "overflow-hidden border-transparent" : "border-r border-border"
                }`}
              >
                <div className="w-full h-full pr-4 overflow-y-auto">
                  {leftSidebar}
                </div>
                {/* Resizer Handle */}
                {!isLeftCollapsed && (
                  <div
                    onMouseDown={startResizing}
                    className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/40 active:bg-primary transition-all z-10"
                  />
                )}
                {/* Toggle Collapse button overlay */}
                <button
                  onClick={toggleLeftSidebar}
                  className="absolute -right-3 top-4 h-6 w-6 rounded-full border border-border bg-card shadow-md flex items-center justify-center text-muted-foreground hover:text-foreground z-20"
                >
                  {isLeftCollapsed ? <ChevronRightIcon className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
                </button>
              </div>
            )}

            {/* 2. Fluid Main Workspace Content */}
            <div
              className={`flex-grow min-w-0 overflow-hidden flex flex-col justify-between ${
                leftSidebar
                  ? (isLeftCollapsed ? "lg:col-span-9" : "lg:col-span-6")
                  : (rightSidebar ? "lg:col-span-8" : "lg:col-span-12")
              }`}
            >
              <section className="border border-border rounded-3xl bg-card/40 p-5 md:p-8 shadow-xs relative overflow-hidden backdrop-blur-xs flex-1">
                <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-purple-500 to-indigo-500" />
                <div className="w-full h-full flex flex-col justify-center">
                  {state === "loading" ? (
                    <SkeletonTool type={(tool as any).skeletonType || "tool"} />
                  ) : state === "processing" ? (
                    <ExperienceProgressPipeline />
                  ) : state === "success" ? (
                    <ExperienceSuccess tool={tool} onReset={dismiss} />
                  ) : (state === "error" || state === "timeout") ? (
                    <ExperienceErrorView />
                  ) : state === "empty" && emptyConfig ? (
                    <EmptyState
                      preset={emptyConfig.preset}
                      title={emptyConfig.title}
                      description={emptyConfig.description}
                      action={emptyConfig.action}
                      sampleFiles={emptyConfig.sampleFiles}
                    />
                  ) : (
                    children
                  )}
                </div>
              </section>
            </div>

            {/* 3. Sticky Right Sidebar (Collapses to bottom on mobile) */}
            {rightSidebar && (
              <div className="lg:col-span-4 w-full flex flex-col shrink-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-140px)] overflow-y-auto space-y-4">
                {rightSidebar}
              </div>
            )}
          </div>
        </div>

        {/* -----------------------------------------------
            Footer Educational & SEO Information Blocks
        ------------------------------------------------- */}
        <ToolEducationalSections tool={tool} allTools={allTools} />
        <AdPlacement position="sponsored-link" className="pt-2" />

      </div>
    </div>
  );
}
export default ToolWorkspaceLayout;
