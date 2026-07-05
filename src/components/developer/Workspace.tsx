// src/components/developer/Workspace.tsx

"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { CloudOff, ShieldAlert, Sparkles, Home, ChevronRight, Menu, X } from "lucide-react";
import Link from "next/link";

// Import modules
import { DeveloperEngine } from "@/lib/developer/engine";
import { DeveloperToolConfig, DEVELOPER_TOOLS_REGISTRY } from "@/lib/developer/registry";
import { DeveloperError, makeError } from "@/lib/developer/errors";
import {
  UndoRedoStack,
  initStack,
  pushState,
  undoState,
  redoState,
  getDeveloperHistory,
  addDeveloperHistoryItem,
  HistoryItem
} from "@/lib/developer/history";
import { copyToClipboard, pasteFromClipboard } from "@/lib/developer/clipboard";
import { getDeveloperSettings, DeveloperSettingsState, saveDeveloperSettings } from "@/lib/developer/settings";
import { createChecksumWorker } from "@/lib/developer/checksum";

// Import components
import { DeveloperSidebar } from "./Sidebar";
import { DeveloperToolbar } from "./Toolbar";
import { DeveloperEditor } from "./Editor";
import { DeveloperResult } from "./Result";
import { DeveloperOptions } from "./Options";
import { DeveloperStats } from "./Stats";
import { DeveloperInspector } from "./Inspector";
import { DeveloperErrorPanel } from "./Error";
import { DeveloperSettings as SettingsModal } from "./Settings";
import { DeveloperExport as ExportModal } from "./Export";
import { DeveloperHistory as HistoryModal } from "./History";
import { DeveloperExamples as ExamplesModal } from "./Examples";
import { DeveloperSkeleton } from "./Skeleton";

interface DeveloperWorkspaceProps {
  activeTool: string;
}

export function DeveloperWorkspace({ activeTool }: DeveloperWorkspaceProps) {
  // 1. Tool Configuration
  const config = DeveloperEngine.getToolConfig(activeTool);

  // 2. Global Preferences
  const [settings, setSettings] = useState<DeveloperSettingsState>(() => getDeveloperSettings());

  // 3. Core Input State with Undo/Redo stack
  const [stack, setStack] = useState<UndoRedoStack<any>>(() => initStack(""));
  const inputVal = stack.present;

  // 4. Engine Output States
  const [outputVal, setOutputVal] = useState<any>("");
  const [errorVal, setErrorVal] = useState<DeveloperError | undefined>(undefined);
  const [timeMs, setTimeMs] = useState<number>(0);
  const [memoryUsage, setMemoryUsage] = useState<number | undefined>(undefined);

  // 5. Tool Specific Options States
  const [options, setOptions] = useState<Record<string, any>>(() => {
    const defaults: Record<string, any> = {};
    config.options.forEach((opt) => {
      defaults[opt.key] = opt.default;
    });
    return defaults;
  });

  // 6. Support Toggles and Modals
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isExamplesOpen, setIsExamplesOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wordWrap, setWordWrap] = useState(settings.wordWrap);
  const [isFavorite, setIsFavorite] = useState(false);
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);

  // 7. Checksum Hashing specific states
  const [fileProgress, setFileProgress] = useState<number>(-1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const workerRef = useRef<Worker | null>(null);

  // 8. Offline tracking
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsOffline(!navigator.onLine);
      const onlineHandler = () => setIsOffline(false);
      const offlineHandler = () => setIsOffline(true);
      window.addEventListener("online", onlineHandler);
      window.addEventListener("offline", offlineHandler);
      return () => {
        window.removeEventListener("online", onlineHandler);
        window.removeEventListener("offline", offlineHandler);
      };
    }
  }, []);

  // Fetch initial history logs
  useEffect(() => {
    setHistoryList(getDeveloperHistory(activeTool));
  }, [activeTool]);

  // Reset tool inputs when switching tools
  useEffect(() => {
    if (settings.clearOnSwitch) {
      setStack(initStack(""));
      setOutputVal("");
      setErrorVal(undefined);
    } else {
      // Seed default example if input is empty
      const examples = config.examples;
      if (examples && examples.length > 0 && !stack.present) {
        setStack(initStack(examples[0].input));
        if (examples[0].options) {
          setOptions((prev) => ({ ...prev, ...examples[0].options }));
        }
      }
    }
    setSelectedFile(null);
    setFileProgress(-1);
    setIsFullscreen(false);
  }, [activeTool, settings.clearOnSwitch]);

  // Capture memory overhead if performance memory API is supported
  const captureMemory = () => {
    if (typeof window !== "undefined" && (window.performance as any).memory) {
      setMemoryUsage((window.performance as any).memory.usedJSHeapSize);
    }
  };

  // Central Tool Runner (runs automatically on inputs change - debounced)
  const runPipeline = useCallback(async (currentInput: any, currentOptions: Record<string, any>) => {
    if (activeTool === "checksum-calculator" && selectedFile) {
      // Hashing files is explicitly triggered manually or via worker
      return;
    }

    if (activeTool === "base64-image-encoder" && typeof currentInput === "string" && currentInput && !currentInput.startsWith("data:")) {
      // Image editor snaps photo or Snaps upload, skip if non-empty string that is not a Data URI
      return;
    }

    captureMemory();
    const result = await DeveloperEngine.runTool(activeTool, currentInput, currentOptions);
    
    setOutputVal(result.output);
    setErrorVal(result.error);
    setTimeMs(result.timeMs);

    // Save running log history if successful and non-empty
    if (!result.error && currentInput) {
      const updatedHistory = addDeveloperHistoryItem(activeTool, currentInput, result.output, result.timeMs);
      setHistoryList(updatedHistory);
    }
  }, [activeTool, selectedFile]);

  // Debouncing automatic execution loop
  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputVal !== undefined && inputVal !== null) {
        runPipeline(inputVal, options);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [inputVal, options, runPipeline]);

  // Keyboard Shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+S)
  useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z") {
        e.preventDefault();
        setStack((prev) => undoState(prev));
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "y") {
        e.preventDefault();
        setStack((prev) => redoState(prev));
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, []);

  // Set inputs manually (push to Undo/Redo stack)
  const handleInputChange = (val: any) => {
    setStack((prev) => pushState(prev, val));
  };

  // Option configurations updates
  const handleOptionChange = (key: string, val: any) => {
    setOptions((prev) => ({ ...prev, [key]: val }));
  };

  // File select logic
  const handleFileSelect = (file: File) => {
    if (config.supportedInput === "image") {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        handleInputChange(base64);
        setOutputVal(base64);
        setTimeMs(1);
        setErrorVal(undefined);
      };
      reader.readAsDataURL(file);
      return;
    }

    setSelectedFile(file);
    setFileProgress(0);
    setStack(initStack(`File: ${file.name} (${file.size} bytes)`));

    if (workerRef.current) {
      workerRef.current.terminate();
    }

    // Spawn Background checksum worker
    const worker = createChecksumWorker();
    workerRef.current = worker;

    worker.onmessage = (e) => {
      const { type, progress, hash, timeMs, error } = e.data;
      if (type === "progress") {
        setFileProgress(progress);
      } else if (type === "success") {
        setFileProgress(-1);
        setOutputVal(hash);
        setTimeMs(timeMs);
        setErrorVal(undefined);
        addDeveloperHistoryItem(activeTool, `File: ${file.name}`, hash, timeMs);
        setHistoryList(getDeveloperHistory(activeTool));
        toast.success("File hashed successfully!");
      } else if (type === "error") {
        setFileProgress(-1);
        setErrorVal(makeError("File Hashing Failed", error));
        toast.error("Hashing failed.");
      }
    };

    worker.postMessage({
      file,
      algorithm: options.algorithm || "SHA-256",
      uppercase: options.uppercase || false
    });
  };

  // Toolbar Actions
  const handleCopy = async () => {
    const dataToCopy = typeof outputVal === "string" ? outputVal : JSON.stringify(outputVal, null, 2);
    const success = await copyToClipboard(dataToCopy);
    if (success) {
      setIsCopied(true);
      toast.success("Output copied to clipboard!");
      setTimeout(() => setIsCopied(false), 2000);
    } else {
      toast.error("Failed to copy output.");
    }
  };

  const handlePaste = async () => {
    const pasted = await pasteFromClipboard();
    if (pasted) {
      handleInputChange(pasted);
      toast.success("Text pasted successfully!");
    }
  };

  const handleClear = () => {
    setStack(initStack(""));
    setOutputVal("");
    setErrorVal(undefined);
    setSelectedFile(null);
    setFileProgress(-1);
    if (workerRef.current) {
      workerRef.current.terminate();
    }
  };

  const handleReset = () => {
    const defaults: Record<string, any> = {};
    config.options.forEach((opt) => {
      defaults[opt.key] = opt.default;
    });
    setOptions(defaults);
    toast.success("Configurations reset to default.");
  };

  const handleSaveSettings = (newSettings: Partial<DeveloperSettingsState>) => {
    const updated = saveDeveloperSettings(newSettings);
    setSettings(updated);
    if (newSettings.wordWrap !== undefined) {
      setWordWrap(newSettings.wordWrap);
    }
  };

  const isOnlineRequired = activeTool === "dns-lookup" || activeTool === "ip-lookup";

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-background text-foreground font-sans selection:bg-primary/20 overflow-hidden">
      {/* 1. Category Sidebar */}
      <div className={`${isSidebarOpen ? "block fixed inset-0 z-40 lg:relative lg:block" : "hidden lg:block"} shrink-0`}>
        <DeveloperSidebar activeTool={activeTool} />
      </div>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header toolbar */}
        <header className="border-b border-border bg-card/15 px-6 py-3 flex items-center justify-between shrink-0 select-none">
          <nav className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            <Link href="/" className="hover:text-foreground flex items-center gap-1 transition-colors">
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
            <ChevronRight className="h-3 w-3" />
            <Link href="/tools/developer-tools" className="hover:text-foreground transition-colors">
              Developer Tools
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-foreground font-bold">{config.title}</span>
          </nav>
          
          <div className="flex gap-2">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 border border-border/80 hover:bg-muted/40 rounded-xl transition-all"
            >
              {isSidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Workspace Body container */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 scrollbar-thin">
          {/* Tool title & summary banner */}
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card/25 p-6 shadow-sm">
            <div className="absolute top-0 right-0 -mt-20 -mr-20 h-60 w-60 rounded-full bg-primary/5 blur-3xl" />
            <div className="relative z-10 space-y-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{config.title}</h1>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-3xl">{config.description}</p>
            </div>
          </div>

          {/* Offline Guard */}
          {isOffline && isOnlineRequired ? (
            <div className="border border-destructive/20 bg-destructive/5 rounded-3xl p-8 text-center flex flex-col items-center justify-center gap-4 py-16 animate-in zoom-in-95 duration-200 select-none">
              <div className="p-4 bg-destructive/10 rounded-full text-destructive">
                <CloudOff className="h-10 w-10" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-base font-bold text-destructive">Network Geolocation / DNS Connection Offline</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  DNS and IP Lookup require querying active public name registers and geodatabases. Please reconnect to the internet and retry.
                </p>
              </div>
              <button
                onClick={() => setIsOffline(!navigator.onLine)}
                className="px-5 py-2 bg-destructive text-destructive-foreground font-bold rounded-xl hover:bg-destructive/95 transition-all text-xs"
              >
                Reconnect & Retry
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Universal Workspace Controls */}
              <DeveloperToolbar
                onUndo={() => setStack((prev) => undoState(prev))}
                onRedo={() => setStack((prev) => redoState(prev))}
                onCopy={handleCopy}
                onPaste={handlePaste}
                onClear={handleClear}
                onReset={handleReset}
                onFullscreen={() => setIsFullscreen(!isFullscreen)}
                onWordWrap={() => setWordWrap(!wordWrap)}
                onHistoryToggle={() => setIsHistoryOpen(true)}
                onFavoritesToggle={() => setIsFavorite(!isFavorite)}
                onExamplesToggle={() => setIsExamplesOpen(true)}
                onSettingsToggle={() => setIsSettingsOpen(true)}
                
                canUndo={stack.past.length > 0}
                canRedo={stack.future.length > 0}
                isCopied={isCopied}
                isFullscreen={isFullscreen}
                isWordWrap={wordWrap}
                isFavorite={isFavorite}
                hasSwap={config.supportedInput === "text" && config.supportedOutput === "text"}
                onSwap={() => {
                  const temp = inputVal;
                  handleInputChange(outputVal);
                  setOutputVal(temp);
                }}
              />

              {/* Dynamic configurations form panel */}
              <DeveloperOptions
                schemas={config.options}
                options={options}
                onOptionChange={handleOptionChange}
              />

              {/* Warnings and execution error panels */}
              {errorVal && (
                <DeveloperErrorPanel error={errorVal} onRetry={() => runPipeline(inputVal, options)} />
              )}

              {/* Dual Editors workspace panels */}
              <div className={`grid grid-cols-1 ${isFullscreen ? "" : "lg:grid-cols-2"} gap-6`}>
                <DeveloperEditor
                  toolSlug={activeTool}
                  inputType={config.supportedInput}
                  value={inputVal}
                  onChange={handleInputChange}
                  wordWrap={wordWrap}
                  fontSize={settings.fontSize}
                  fileProgress={fileProgress}
                  onFileSelect={handleFileSelect}
                />

                {!isFullscreen && (
                  <DeveloperResult
                    toolSlug={activeTool}
                    outputType={config.supportedOutput}
                    value={outputVal}
                    wordWrap={wordWrap}
                    fontSize={settings.fontSize}
                  />
                )}
              </div>

              {/* Diagnostics inspector */}
              <DeveloperInspector
                toolSlug={activeTool}
                value={outputVal}
                input={inputVal}
                options={options}
              />

              {/* Core analytics statistics panel */}
              <DeveloperStats
                timeMs={timeMs}
                inputSize={typeof inputVal === "string" ? inputVal.length : 0}
                outputSize={typeof outputVal === "string" ? outputVal.length : 0}
                memoryUsage={memoryUsage}
              />
            </div>
          )}
        </div>
      </div>

      {/* Support Modals overlay panels */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        content={typeof outputVal === "string" ? outputVal : JSON.stringify(outputVal, null, 2)}
        toolSlug={activeTool}
      />

      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        toolSlug={activeTool}
        history={historyList}
        setHistory={setHistoryList}
        onRestore={(item) => {
          handleInputChange(item.input);
          setOutputVal(item.output);
          setTimeMs(item.timeMs || 0);
          toast.success("Run configuration history log loaded!");
        }}
      />

      <ExamplesModal
        isOpen={isExamplesOpen}
        onClose={() => setIsExamplesOpen(false)}
        toolSlug={activeTool}
        onSelectExample={(ex) => {
          handleInputChange(ex.input);
          if (ex.options) {
            setOptions((prev) => ({ ...prev, ...ex.options }));
          }
          toast.success(`Loaded sample: ${ex.title}`);
        }}
      />
    </div>
  );
}
