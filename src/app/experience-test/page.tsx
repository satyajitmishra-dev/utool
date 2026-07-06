// src/app/experience-test/page.tsx

"use client";

import React, { useState, useEffect } from "react";
import { useExperience, ErrorCategory, EmptyPreset } from "@/context/ExperienceContext";
import { ToolWorkspaceLayout } from "@/components/layout/ToolWorkspaceLayout";
import { ErrorBoundary } from "@/components/system/ErrorBoundary";
import { RegistryTool } from "@/types/tool-registry";
import {
  Settings2, Sparkles, AlertTriangle, Play, RefreshCw,
  FolderOpen, Star, HelpCircle, Code, ShieldAlert, Cpu
} from "lucide-react";
import { toast } from "sonner";

// Simulated tool registry metadata
const TEST_TOOL: RegistryTool & { skeletonType?: string } = {
  id: "test-experience-simulator",
  name: "Platform Experience Simulator",
  slug: "experience-test",
  category: "Developer",
  primaryTag: "Developer",
  relatedTools: [],
  iconTag: "FileCode",
  description: "Enterprise testbed for simulating loading, skeletons, smart errors, retries, and success metrics.",
  isActive: true,
  seoMeta: {
    title: "UTool Simulator",
    h1: "UTool Global Experience Simulator",
    description: "Test environment for UTool platform experience.",
    keywords: ["test", "experience", "simulator"],
  },
  benefits: [
    { title: "Smart Routing", desc: "Intercepts failures instantly without page refreshes." },
    { title: "Draft Caching", desc: "No input data is lost if connection drops or tab changes." },
  ],
  howItWorks: [
    "Select any error or loading category from the sidebar panel.",
    "Observe how the central workspace view automatically intercepts the rendering.",
    "Verify dark mode, RTL layouts, keyboard navigation, and retry countdown animations.",
  ],
};

// Dummy crashing component to test Error Boundary
function CrashButton() {
  const [shouldCrash, setShouldCrash] = useState(false);

  if (shouldCrash) {
    throw new Error("Simulated React Crash: Unhandled state exception occurred in pipeline.");
  }

  return (
    <button
      onClick={() => setShouldCrash(true)}
      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-xs font-bold text-red-500 transition-all cursor-pointer shadow-xs"
    >
      <AlertTriangle size={14} className="animate-pulse" />
      Simulate React Render Crash
    </button>
  );
}

export default function ExperienceTestPage() {
  const experience = useExperience();
  const [selectedPanel, setSelectedPanel] = useState<"states" | "skeletons" | "pipeline" | "draft">("states");
  const [draftText, setDraftText] = useState("");

  // Sync draft text state with local storage
  useEffect(() => {
    const saved = experience.restoreDraft("experience-test");
    if (saved?.text) {
      setDraftText(saved.text);
    }

    // Listen to custom restore event
    const handleRestore = (e: any) => {
      if (e.detail?.text) {
        setDraftText(e.detail.text);
      }
    };
    window.addEventListener("utool_restore_experience-test", handleRestore);
    return () => window.removeEventListener("utool_restore_experience-test", handleRestore);
  }, []);

  const handleSaveDraft = (val: string) => {
    setDraftText(val);
    experience.saveDraft("experience-test", { text: val });
  };

  const handleClearDraft = () => {
    setDraftText("");
    experience.discardDraft("experience-test");
    toast.success("Draft cache cleared.");
  };

  // Simulate Progressive Pipeline
  const runProgressivePipeline = () => {
    const pipelineStages = [
      "uploading",
      "validating",
      "reading",
      "preparing",
      "processing",
      "optimizing",
      "generating",
      "finalizing",
    ];

    let currentIdx = 0;
    let progress = 0;

    experience.processing(pipelineStages, pipelineStages[0], 0);

    const timer = setInterval(() => {
      progress += 5;
      if (progress >= 100) {
        clearInterval(timer);
        experience.success({
          timeMs: 2400,
          originalSize: 1540200,
          outputSize: 495100,
          creditsConsumed: 1,
          charsProcessed: 48500,
        });
        toast.success("Simulation Complete!");
        return;
      }

      // Transition stages
      const stageIdx = Math.floor((progress / 100) * pipelineStages.length);
      if (stageIdx !== currentIdx && stageIdx < pipelineStages.length) {
        currentIdx = stageIdx;
      }

      experience.processing(pipelineStages, pipelineStages[currentIdx], progress);
    }, 200);
  };

  // Smart Error simulation triggers
  const triggerSmartError = (cat: ErrorCategory) => {
    experience.error(cat, {
      code: `ERR_${cat.toUpperCase().replace(/-/g, "_")}_LOG`,
      message: `Simulated error of category: ${cat}`,
      details: "Telemetry Log: Exception triggered programmatically. User agent verified. Connection latency active.",
      onRetry: () => {
        toast.success("Retry executed successfully!");
        experience.dismiss();
      },
    });
  };

  // Empty presets simulator
  const triggerEmptyState = (preset: EmptyPreset) => {
    experience.empty(preset, {
      action: {
        label: "Primary Reset",
        onClick: () => {
          toast.success("Action triggered!");
          experience.dismiss();
        },
      },
    });
  };

  return (
    <div className="relative min-h-screen w-full flex">
      {/* Sidebar Control Panel Drawer */}
      <div className="fixed top-0 left-0 bottom-0 z-40 w-80 bg-card border-r border-border p-5 flex flex-col gap-6 shadow-xl overflow-y-auto">
        <div className="flex justify-between items-center pb-3 border-b border-border/60">
          <span className="text-sm font-extrabold tracking-tight text-foreground flex items-center gap-1.5">
            <Settings2 size={16} className="text-primary" />
            Simulator Console
          </span>
          <span className="text-[9px] font-mono bg-primary/10 text-primary px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            v1.6
          </span>
        </div>

        {/* Console Tab Toggles */}
        <div className="grid grid-cols-2 gap-1.5 p-0.5 bg-muted/40 rounded-xl border border-border/40">
          <button
            onClick={() => { setSelectedPanel("states"); experience.dismiss(); }}
            className={`px-2 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
              selectedPanel === "states" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            States
          </button>
          <button
            onClick={() => { setSelectedPanel("skeletons"); experience.loading(); }}
            className={`px-2 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
              selectedPanel === "skeletons" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Skeletons
          </button>
        </div>

        {/* Panel 1: Operational States */}
        {selectedPanel === "states" && (
          <div className="flex-1 flex flex-col gap-5">
            
            {/* Smart Errors Section */}
            <div className="space-y-2">
              <span className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-widest block text-left">
                Smart Error Classification
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  "validation-error", "user-error", "network-error", "timeout",
                  "api-error", "ai-failure", "browser-unsupported", "permission-error",
                  "memory-limit", "storage-full", "file-too-large", "corrupted-file",
                  "quota-reached", "upgrade-required", "server-error", "unknown-error"
                ].map((err) => (
                  <button
                    key={err}
                    onClick={() => triggerSmartError(err as ErrorCategory)}
                    className="px-2 py-1.5 bg-card border border-border/80 hover:border-red-500/20 hover:bg-red-500/5 text-left text-[10px] font-semibold text-muted-foreground hover:text-red-500 rounded-xl transition-all truncate cursor-pointer"
                  >
                    ⚠ {err.replace("-error", "")}
                  </button>
                ))}
              </div>
            </div>

            {/* Empty states Section */}
            <div className="space-y-2">
              <span className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-widest block text-left">
                Empty Preset Cards
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {["no-history", "no-favorites", "no-search", "no-uploads"].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => triggerEmptyState(preset as EmptyPreset)}
                    className="px-2 py-1.5 bg-card border border-border hover:border-primary/20 hover:bg-muted text-left text-[10px] font-semibold text-muted-foreground hover:text-foreground rounded-xl transition-all truncate cursor-pointer"
                  >
                    📂 {preset.replace("no-", "")}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Operations */}
            <div className="space-y-2 pt-2 border-t border-border/60">
              <span className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-widest block text-left">
                Interactive Pipelines
              </span>
              <button
                onClick={runProgressivePipeline}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-md shadow-primary/10 hover:shadow-lg cursor-pointer transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Play size={13} />
                  Run Progressive Pipeline
                </span>
              </button>

              <button
                onClick={() => experience.success({
                  timeMs: 1420,
                  originalSize: 5204100,
                  outputSize: 1820400,
                  creditsConsumed: 1
                })}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-emerald-500/10 bg-emerald-500/5 hover:bg-emerald-500/10 text-xs font-bold text-emerald-500 cursor-pointer transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles size={13} />
                  Trigger Success View
                </span>
              </button>
            </div>
            
          </div>
        )}

        {/* Panel 2: Skeleton Library */}
        {selectedPanel === "skeletons" && (
          <div className="flex-1 flex flex-col gap-2">
            <span className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-widest block text-left mb-2">
              Select Skeleton Layout
            </span>
            {[
              { label: "Default Layout", value: "tool" },
              { label: "Data Tables", value: "table" },
              { label: "Workspace Editor", value: "editor" },
              { label: "File Dropzone", value: "uploader" },
              { label: "AI Conversations", value: "chat" },
              { label: "Analytical Charts", value: "charts" },
              { label: "Dashboard Cards", value: "dashboard" }
            ].map((layout) => (
              <button
                key={layout.value}
                onClick={() => {
                  TEST_TOOL.skeletonType = layout.value;
                  experience.loading();
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                  (TEST_TOOL.skeletonType || "tool") === layout.value
                    ? "bg-primary text-white shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {layout.label}
              </button>
            ))}
          </div>
        )}

        {/* Footer info: Reset actions */}
        <div className="pt-4 border-t border-border/60 flex flex-col gap-2">
          <button
            onClick={() => experience.dismiss()}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold text-foreground transition-all cursor-pointer"
          >
            <RefreshCw size={13} />
            Reset State to Idle
          </button>
        </div>
      </div>

      {/* Main Workspace Frame rendering interceptor (pushes pl-80 for sidebar space) */}
      <div className="flex-1 pl-80 min-w-0">
        <ErrorBoundary>
          <ToolWorkspaceLayout tool={TEST_TOOL}>
            
            {/* Standard tool workspace display if state is 'idle' */}
            <div className="flex flex-col gap-6 py-4 animate-fade-in text-left">
              <div className="space-y-1">
                <span className="text-xs font-bold text-primary flex items-center gap-1">
                  <Code size={14} /> Workspace Status: Idle
                </span>
                <h3 className="text-xl font-extrabold text-foreground">Interactive Sandbox Area</h3>
                <p className="text-xs text-muted-foreground">
                  The system is currently idle. Type in the draft cache box below, then reload the browser window to test draft restore prompts, or click the render crash button to check the error boundary interceptor.
                </p>
              </div>

              {/* Draft session cache tester */}
              <div className="glass-card p-5 rounded-2xl border border-border bg-card/40 flex flex-col gap-3">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  Draft Caching Sandbox
                </span>
                <textarea
                  value={draftText}
                  onChange={(e) => handleSaveDraft(e.target.value)}
                  placeholder="Type draft text notes here... (e.g. unfinished conversion prompts)"
                  className="w-full h-24 rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all resize-none"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={handleClearDraft}
                    className="px-4 py-2 rounded-full border border-border bg-card hover:bg-muted text-[10px] font-bold cursor-pointer"
                  >
                    Clear Draft Cache
                  </button>
                </div>
              </div>

              {/* Runtime boundary crash tester */}
              <div className="glass-card p-5 rounded-2xl border border-border bg-card/40 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-0.5 text-left">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                    React Exception Sandbox
                  </span>
                  <span className="text-[11px] text-muted-foreground block">
                    Crashes rendering to verify the Error Boundary prevents full website blank screen.
                  </span>
                </div>
                <CrashButton />
              </div>

            </div>
          </ToolWorkspaceLayout>
        </ErrorBoundary>
      </div>
    </div>
  );
}
