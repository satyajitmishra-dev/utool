"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Sparkles, BrainCircuit, Play, Pause, Square, MessageSquare, ChevronLeft, ChevronRight, Menu, HelpCircle, User } from "lucide-react";
import { AI_TOOLS_REGISTRY, AIToolConfig } from "@/lib/ai/registry";
import { useAIEngine, useAIQuota } from "@/lib/ai/hooks";
import { getToolDraft, saveToolDraft } from "@/lib/ai/storage";
import { AIInput } from "./AIInput";
import { AIOutput } from "./AIOutput";
import { AIToolbar } from "./AIToolbar";
import { AIHistory } from "./AIHistory";
import { AITemplates } from "./AITemplates";
import { AIPromptLibrary } from "./AIPromptLibrary";
import { AIModelSelector } from "./AIModelSelector";
import { AIQuota } from "./AIQuota";
import { AIExamples } from "./AIExamples";
import { AIStreaming } from "./AIStreaming";
import { AIConversation, ChatMessage } from "./AIConversation";
import { AIResultActions } from "./AIResultActions";
import { AIUsageIndicator } from "./AIUsageIndicator";
import { AISettings } from "./AISettings";
import { AIProgress } from "./AIProgress";
import { AIError } from "./AIError";
import { tts } from "@/lib/ai/speech";
import { AIHistoryItem } from "@/lib/ai/history";
import { usePro } from "@/hooks/use-pro";

// Custom confetti animation using pure CSS keyframes
function triggerConfettiEffect() {
  const container = document.createElement("div");
  container.className = "fixed inset-0 pointer-events-none z-50 overflow-hidden";
  document.body.appendChild(container);

  for (let i = 0; i < 60; i++) {
    const particle = document.createElement("div");
    particle.className = "absolute h-2.5 w-2.5 rounded-xs animate-ping";
    
    // Random color
    const colors = ["#2563eb", "#10b981", "#8b5cf6", "#ec4899", "#f59e0b"];
    particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    
    // Random position & speed
    particle.style.left = `${Math.random() * 100}vw`;
    particle.style.top = `-20px`;
    
    // Inline style animations
    particle.animate(
      [
        { transform: `translate(0, 0) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${(Math.random() - 0.5) * 200}px, 105vh) rotate(${Math.random() * 360}deg)`, opacity: 0 }
      ],
      {
        duration: 1500 + Math.random() * 1500,
        easing: "ease-out"
      }
    );

    container.appendChild(particle);
  }

  setTimeout(() => {
    container.remove();
  }, 3500);
}

interface AIWorkspaceProps {
  activeToolId: string;
}

export function AIWorkspace({ activeToolId }: AIWorkspaceProps) {
  const toolConfig = AI_TOOLS_REGISTRY[activeToolId];
  if (!toolConfig) {
    return <div className="p-8 text-center text-error">Tool config not found for: {activeToolId}</div>;
  }

  // 1. STATE MANAGEMENT
  const [inputs, setInputs] = useState<Record<string, any>>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"inputs" | "output" | "history">("inputs"); // Mobile tab selector
  
  // Advanced Settings overrides
  const [temperature, setTemperature] = useState(0.7);
  const [topP, setTopP] = useState(0.9);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [modelPreference, setModelPreference] = useState<"fast" | "balanced" | "smart">("balanced");

  // Multi-step workflow state
  const [workflowSteps, setWorkflowSteps] = useState<any[]>([]);
  const [currentStepId, setCurrentStepId] = useState("");

  // Conversation/Follow-up chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  
  // TTS Play state
  const [ttsSpeaking, setTtsSpeaking] = useState(false);

  // Panels drag-resize toggles (Desktop)
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);

  // Drag widths
  const [leftWidth, setLeftWidth] = useState(280);
  const [rightWidth, setRightWidth] = useState(360);
  const [isLeftResizing, setIsLeftResizing] = useState(false);
  const [isRightResizing, setIsRightResizing] = useState(false);

  const startLeftResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsLeftResizing(true);
  };

  const startRightResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsRightResizing(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isLeftResizing) {
        const newWidth = Math.max(200, Math.min(450, e.clientX));
        setLeftWidth(newWidth);
      } else if (isRightResizing) {
        const newWidth = Math.max(280, Math.min(500, window.innerWidth - e.clientX));
        setRightWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsLeftResizing(false);
      setIsRightResizing(false);
    };

    if (isLeftResizing || isRightResizing) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "none";
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "";
    };
  }, [isLeftResizing, isRightResizing]);

  // Hook entry points
  const {
    loading,
    stage,
    progress,
    output,
    setOutput,
    error,
    metrics,
    generate,
    cancel
  } = useAIEngine();

  const { refresh: refreshQuota } = useAIQuota(activeToolId);
  const { showUpgrade } = usePro();

  // 2. DRAFT RESTORATION
  useEffect(() => {
    const saved = getDraft(activeToolId);
    if (saved) {
      setInputs(saved);
    } else {
      // Set defaults
      const defaults: Record<string, any> = {};
      toolConfig.inputs.forEach((input) => {
        if (input.default !== undefined) {
          defaults[input.name] = input.default;
        }
      });
      setInputs(defaults);
    }

    // Set workflow steps if defined
    if (toolConfig.workflowSteps && toolConfig.workflowSteps.length > 0) {
      const initialSteps = toolConfig.workflowSteps.map(s => ({
        id: s.id,
        name: s.name,
        status: "pending" as const
      }));
      setWorkflowSteps(initialSteps);
      setCurrentStepId(initialSteps[0].id);
    } else {
      setWorkflowSteps([]);
    }

    // Clear output on tool switch
    setOutput("");
    setChatMessages([]);
    setTtsSpeaking(false);
    tts.stop();
  }, [activeToolId, toolConfig]);

  // Listen to engine progress to update dynamic workflows
  useEffect(() => {
    if (workflowSteps.length > 0 && loading) {
      setWorkflowSteps((prev) => {
        const updated = [...prev];
        if (progress < 40) {
          if (updated[0]) updated[0].status = "processing";
          setCurrentStepId(workflowSteps[0].id);
        } else if (progress < 80) {
          if (updated[0]) updated[0].status = "completed";
          if (updated[1]) {
            updated[1].status = "processing";
            setCurrentStepId(workflowSteps[1].id);
          }
        } else if (progress === 100) {
          if (updated[0]) updated[0].status = "completed";
          if (updated[1]) updated[1].status = "completed";
          if (updated[2]) {
            updated[2].status = "completed";
            setCurrentStepId(workflowSteps[2].id);
          }
        }
        return updated;
      });
    }
  }, [progress, loading, workflowSteps.length]);

  const getDraft = (id: string) => getToolDraft(id);

  // 3. AUTO-SAVE DRAFTS ON VALUE CHANGE
  const handleInputChange = (name: string, value: any) => {
    const updated = { ...inputs, [name]: value };
    setInputs(updated);
    saveToolDraft(activeToolId, updated);
  };

  // Restores templates / history configurations
  const handleSelectTemplate = (templateInputs: Record<string, any>) => {
    setInputs(templateInputs);
    saveToolDraft(activeToolId, templateInputs);
  };

  const handleRestoreHistory = (historyItem: AIHistoryItem) => {
    setInputs(historyItem.inputs);
    setOutput(historyItem.output);
    setActiveTab("output");
    setChatMessages([]);
  };

  // 4. MAIN GENERATE PIPELINE
  const handleGenerate = async () => {
    // Prepare workflow stepping statuses
    if (workflowSteps.length > 0) {
      setWorkflowSteps(prev => prev.map((step, idx) => ({
        ...step,
        status: idx === 0 ? "processing" : "pending"
      })));
    }

    try {
      // Switch active tab to results immediately on mobile
      setActiveTab("output");

      const res = await generate({
        toolId: activeToolId,
        inputs,
        file: selectedFile || undefined,
        modelPreference,
        temperature,
        top_p: topP,
        maxTokens,
        systemPromptOverride: systemPrompt || undefined
      });

      // Confetti gamification on first completions
      const hasGeneratedBefore = localStorage.getItem("utool_first_gen_success");
      if (!hasGeneratedBefore) {
        triggerConfettiEffect();
        localStorage.setItem("utool_first_gen_success", "true");
      }

      refreshQuota();
    } catch (e: any) {
      if (e.message?.includes("QUOTA_EXCEEDED")) {
        showUpgrade();
      }
    }
  };

  // 5. FOLLOW-UP REFINEMENT ACTIONS
  const handleSendMessage = async (text: string) => {
    const updatedMessages = [...chatMessages, { role: "user" as const, content: text }];
    setChatMessages(updatedMessages);

    try {
      // Call engine with follow-up prompt
      const contextPrompt = `Original generation:\n"${output}"\n\nFollow-up Instruction: ${text}`;
      
      const res = await generate({
        toolId: activeToolId,
        inputs: { ...inputs, topic: contextPrompt }, // Feed follow-up as topic input
        modelPreference,
        temperature,
        top_p: topP,
        maxTokens
      });

      setChatMessages(prev => [...prev, { role: "assistant" as const, content: res.text }]);
      refreshQuota();
    } catch (e: any) {
      if (e.message?.includes("QUOTA_EXCEEDED")) {
        showUpgrade();
      }
    }
  };

  // One-click refinement chips triggers
  const handleActionTriggered = (instruction: string) => {
    handleSendMessage(instruction);
  };

  // 6. TEXT-TO-SPEECH Local Players
  const handleTTSPlay = () => {
    if (ttsSpeaking) {
      tts.pause();
      setTtsSpeaking(false);
    } else {
      setTtsSpeaking(true);
      tts.speak(output, {
        voiceName: inputs.voice,
        speed: inputs.speed,
        pitch: inputs.pitch,
        volume: inputs.volume,
        onEnd: () => setTtsSpeaking(false),
        onError: () => setTtsSpeaking(false)
      });
    }
  };

  const handleTTSStop = () => {
    tts.stop();
    setTtsSpeaking(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-65px)] bg-background">
      {/* Mobile Tab Selectors */}
      <div className="flex sm:hidden border-b border-border bg-card">
        {(["inputs", "output", "history"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-3 text-center text-xs font-bold capitalize transition-all border-b-2 ${
              activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Main Workspace Panels Layout */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Sidebar (Templates & History) */}
        {leftPanelOpen && (
          <aside 
            style={{ width: typeof window !== "undefined" && window.innerWidth >= 640 ? `${leftWidth}px` : undefined }}
            className={`bg-card border-r border-border shrink-0 flex flex-col p-4.5 space-y-6 overflow-y-auto ${
              activeTab === "history" ? "absolute inset-0 z-10 sm:relative w-full" : "hidden sm:flex w-[280px]"
            }`}
          >
            <AITemplates toolId={activeToolId} onSelect={handleSelectTemplate} />
            <AIHistory toolId={activeToolId} onRestore={handleRestoreHistory} />
            <AIPromptLibrary onSelectPrompt={(text) => handleInputChange("topic", text)} />
            <AIQuota toolId={activeToolId} onUpgradeClick={showUpgrade} />
          </aside>
        )}

        {/* Left Resizer Handle */}
        {leftPanelOpen && (
          <div 
            onMouseDown={startLeftResize}
            className="hidden sm:block w-1.5 cursor-col-resize hover:bg-primary/20 active:bg-primary transition-colors shrink-0 z-20 self-stretch border-r border-transparent hover:border-primary/10"
          />
        )}

        {/* Left panel collapse toggler */}
        <button
          onClick={() => setLeftPanelOpen(!leftPanelOpen)}
          className="hidden sm:flex absolute left-[272px] top-4 z-20 p-1.5 bg-card border border-border rounded-lg text-muted-foreground hover:text-foreground hover:scale-105 transition-all"
          style={{ left: leftPanelOpen ? `${leftWidth - 10}px` : "8px" }}
        >
          {leftPanelOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>

        {/* Right panel collapse toggler */}
        <button
          onClick={() => setRightPanelOpen(!rightPanelOpen)}
          className="hidden sm:flex absolute right-[352px] top-4 z-20 p-1.5 bg-card border border-border rounded-lg text-muted-foreground hover:text-foreground hover:scale-105 transition-all"
          style={{ right: rightPanelOpen ? `${rightWidth - 10}px` : "8px" }}
        >
          {rightPanelOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        {/* Center Panel (Configs & Generate inputs form) */}
        <main className={`flex-1 flex flex-col overflow-y-auto p-4.5 sm:p-6 space-y-5 bg-background/50 ${
          activeTab === "inputs" ? "flex" : "hidden sm:flex"
        }`}>
          {/* Header */}
          <div className="space-y-1.5 pb-4.5 border-b border-border">
            <a href="/tools" className="inline-flex items-center gap-1 text-[10px] font-bold text-muted-foreground hover:text-primary transition-colors mb-1 uppercase tracking-wider">
              ← Back to Tools marketplace
            </a>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-xl text-primary">
                <BrainCircuit className="h-5 w-5" />
              </div>
              <h2 className="text-[17px] font-bold text-foreground">{toolConfig.title}</h2>
            </div>
            <p className="text-xs text-muted-foreground leading-normal max-w-2xl">
              {toolConfig.description}
            </p>
          </div>

          {/* Stepper progress for multi-stage tasks */}
          {workflowSteps.length > 0 && loading && (
            <AIProgress steps={workflowSteps} currentStepId={currentStepId} />
          )}

          {/* Form Actions Toolbar */}
          <AIToolbar
            toolbarConfig={toolConfig.toolbar}
            onClear={() => {
              setInputs({});
              setSelectedFile(null);
            }}
            onPaste={() => navigator.clipboard.readText().then(t => handleInputChange("text", t))}
            onToggleSettings={() => setSettingsOpen(!settingsOpen)}
            settingsOpen={settingsOpen}
          />

          {/* Advanced collapsible settings */}
          {settingsOpen && (
            <AISettings
              temperature={temperature}
              setTemperature={setTemperature}
              topP={topP}
              setTopP={setTopP}
              maxTokens={maxTokens}
              setMaxTokens={setMaxTokens}
              systemPrompt={systemPrompt}
              setSystemPrompt={setSystemPrompt}
            />
          )}

          {/* Inputs Section */}
          <div className="space-y-4">
            <AIInput
              toolConfig={toolConfig}
              inputs={inputs}
              onInputChange={handleInputChange}
              selectedFile={selectedFile}
              onFileSelect={setSelectedFile}
              onFileClear={() => setSelectedFile(null)}
              uploadProgress={progress}
              loading={loading}
            />

            <AIExamples toolId={activeToolId} onSelect={handleSelectTemplate} />

            <AIModelSelector value={modelPreference} onChange={setModelPreference} />
          </div>

          {/* Generate Button Container */}
          <div className="pt-4 flex flex-col sm:flex-row items-center gap-3 sm:justify-between border-t border-border mt-auto">
            <AIUsageIndicator toolId={activeToolId} />
            
            <div className="flex gap-2 w-full sm:w-auto">
              {loading ? (
                <button
                  type="button"
                  onClick={cancel}
                  className="flex-1 sm:flex-none px-6 py-3 border border-border hover:bg-muted text-xs font-semibold text-error rounded-xl transition-all duration-150 active:scale-[0.98]"
                >
                  Cancel Generation
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="flex-1 sm:flex-none px-7 py-3 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all duration-150 shadow-md shadow-primary/10 active:scale-[0.98]"
                >
                  Generate AI Response
                </button>
              )}
            </div>
          </div>
        </main>

        {/* Right Resizer Handle */}
        {rightPanelOpen && (
          <div 
            onMouseDown={startRightResize}
            className="hidden sm:block w-1.5 cursor-col-resize hover:bg-primary/20 active:bg-primary transition-colors shrink-0 z-20 self-stretch border-l border-transparent hover:border-primary/10"
          />
        )}

        {/* Right Panel (Streaming Response & follow-ups) */}
        {rightPanelOpen && (
          <aside 
            style={{ width: typeof window !== "undefined" && window.innerWidth >= 640 ? `${rightWidth}px` : undefined }}
            className={`bg-card border-l border-border shrink-0 flex flex-col p-4.5 space-y-6 overflow-y-auto ${
              activeTab === "output" ? "absolute inset-0 z-10 sm:relative w-full" : "hidden sm:flex w-[360px]"
            }`}
          >
            <div className="space-y-1">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">AI Platform Outputs</h3>
              <p className="text-[10px] text-muted-foreground leading-normal">
                Structured result logs with metrics and refine filters.
              </p>
            </div>

            {/* TTS local controls inside output panel */}
            {activeToolId === "text-to-speech" && output && (
              <div className="flex items-center gap-2 p-3 bg-muted/30 border border-border rounded-xl">
                <button
                  onClick={handleTTSPlay}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-lg"
                >
                  {ttsSpeaking ? <Pause className="h-3 w-3" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{ttsSpeaking ? "Pause" : "Play Speech"}</span>
                </button>
                <button
                  onClick={handleTTSStop}
                  className="p-1.5 hover:bg-muted text-muted-foreground rounded-lg"
                >
                  <Square className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Output parser & skeleton */}
            <div className="space-y-3">
              <AIOutput
                content={output}
                stage={stage}
                metrics={metrics}
                title={toolConfig.title}
              />
              <AIStreaming active={stage === "generating"} />
              {error && <AIError error={error} onRetry={handleGenerate} />}
            </div>

            {/* Refinement Actions chips */}
            {output && stage === "completed" && (
              <div className="space-y-5 pt-4 border-t border-border">
                <AIResultActions onActionTriggered={handleActionTriggered} />
                <AIConversation
                  messages={chatMessages}
                  onSendMessage={handleSendMessage}
                  loading={loading}
                  onClearChat={() => setChatMessages([])}
                />
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
