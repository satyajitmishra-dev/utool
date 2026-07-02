// src/components/tools/shared/security/SecurityWorkspace.tsx

"use client";

import React, { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { ShieldCheck, Lock, Sparkles, AlertCircle, RefreshCw } from "lucide-react";

import { SecurityEngine } from "@/lib/security/engine";
import { PasswordAnalysis } from "@/lib/security/password";
import { DecodedJwt } from "@/lib/security/jwt";
import { cleanInput } from "@/lib/security/validators";
import {
  UndoRedoStack,
  initStack,
  pushState,
  undoState,
  redoState,
  addSecurityHistoryItem
} from "@/lib/security/history";
import { addFavoriteSecurityItem, isFavoriteSecurityItem, removeFavoriteSecurityItem } from "@/lib/security/favorites";
import { copyToClipboard } from "@/lib/security/clipboard";
import { ToolWorkspaceLayout } from "@/components/layout/ToolWorkspaceLayout";
import { getAllTools } from "@/config/tool-registry";

// Import local components
import { SecurityToolbar } from "./SecurityToolbar";
import { SecurityInput } from "./SecurityInput";
import { SecurityResult } from "./SecurityResult";
import { SecurityInspector } from "./SecurityInspector";
import { SecurityFormula } from "./SecurityFormula";
import { SecurityFAQ } from "./SecurityFAQ";
import { SecurityExamples } from "./SecurityExamples";
import { SecuritySettings, SecuritySettingsState } from "./SecuritySettings";
import { SecurityHistory } from "./SecurityHistory";
import { SecurityFavorites } from "./SecurityFavorites";
import { SecurityExport } from "./SecurityExport";
import { SecurityEmptyState } from "./SecurityEmptyState";
import { SecuritySkeleton } from "./SecuritySkeleton";
import { cancelBcryptHash } from "@/lib/security/bcrypt";

interface SecurityWorkspaceProps {
  activeTool: string;
}

export function SecurityWorkspace({ activeTool }: SecurityWorkspaceProps) {
  const config = SecurityEngine.getToolConfig(activeTool);
  const allTools = getAllTools();
  const fullToolMeta = allTools.find(t => t.slug === activeTool) || {
    slug: activeTool,
    name: config.name,
    description: config.description,
    category: "Security",
    status: "Live",
    seoMeta: { title: config.name, description: config.description, h1: config.name },
    benefits: [],
    howItWorks: [],
    faqs: config.faqs || []
  };

  // 1. Core Input & History Stack
  const [stack, setStack] = useState<UndoRedoStack<string>>(() => initStack(""));
  const inputValue = stack.present;

  // 2. Extra inputs/states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileProgress, setFileProgress] = useState<number>(-1);
  const [calcTimeMs, setCalcTimeMs] = useState<number | undefined>(undefined);
  const [textError, setTextError] = useState<string | undefined>(undefined);

  // Password-specific Generator States
  const [genOptions, setGenOptions] = useState({
    length: 16,
    includeUpper: true,
    includeLower: true,
    includeNumbers: true,
    includeSymbols: true,
    excludeSimilar: false,
    excludeAmbiguous: false,
    usePassphrase: false
  });

  // Bcrypt generator rounds progress
  const [bcryptProgress, setBcryptProgress] = useState<number>(-1);

  // JWT Parser verification states
  const [jwtVerified, setJwtVerified] = useState<{ verified: boolean; message: string } | null>(null);

  // 3. UI Panel Toggles
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [settings, setSettings] = useState<SecuritySettingsState>({
    bcryptRounds: 10,
    hashUppercase: false,
    htmlEncodeReservedOnly: true,
    htmlEncodeFormat: "named",
    passwordGeneratorWords: 4,
    autoCopyResult: false
  });

  // Calculations Output Cache
  const [outputResult, setOutputResult] = useState<string>("");
  const [passwordAnalysis, setPasswordAnalysis] = useState<PasswordAnalysis | null>(null);
  const [decodedJwt, setDecodedJwt] = useState<DecodedJwt | null>(null);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync state transitions (pushes to undo stack)
  const handleInputChange = (newVal: string) => {
    setStack(prev => pushState(prev, newVal));
  };

  // Reset calculations
  const handleReset = () => {
    setStack(initStack(""));
    setSelectedFile(null);
    setFileProgress(-1);
    setBcryptProgress(-1);
    cancelBcryptHash();
    setOutputResult("");
    setPasswordAnalysis(null);
    setDecodedJwt(null);
    setJwtVerified(null);
    setCalcTimeMs(undefined);
    setTextError(undefined);
    toast.success("Workspace reset completed.");
  };

  // Share tool configuration
  const handleShare = () => {
    if (typeof window !== "undefined") {
      const shareUrl = `${window.location.origin}/tools/${activeTool}?val=${encodeURIComponent(inputValue)}`;
      copyToClipboard(shareUrl, "Share Link");
    }
  };

  // Verification method for JWT key signatures
  const handleVerifyJwt = async (key: string) => {
    if (!inputValue) return;
    const res = await SecurityEngine.verifyJwtSignature(inputValue, key);
    setJwtVerified(res);
  };

  // Trigger calculations (debounced)
  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    if (!inputValue && !selectedFile) {
      setOutputResult("");
      setPasswordAnalysis(null);
      setDecodedJwt(null);
      setJwtVerified(null);
      setCalcTimeMs(undefined);
      return;
    }

    debounceTimerRef.current = setTimeout(async () => {
      const startTime = performance.now();
      try {
        setTextError(undefined);

        if (activeTool === "password-strength") {
          const analysis = SecurityEngine.analyzePassword(inputValue);
          setPasswordAnalysis(analysis);
          setOutputResult(analysis.strength);
          
          // Add to history list periodically
          if (inputValue.length > 5) {
            addSecurityHistoryItem(activeTool, inputValue, `Entropy: ${analysis.entropy} bits, Strength: ${analysis.strength}`);
            setRefreshTrigger(p => p + 1);
          }
        } 
        
        else if (activeTool === "jwt-parser") {
          const decoded = SecurityEngine.decodeJwt(inputValue);
          if (decoded) {
            setDecodedJwt(decoded);
            setOutputResult(JSON.stringify(decoded.payload, null, 2));
            addSecurityHistoryItem(activeTool, inputValue, `Alg: ${decoded.header.alg || "unknown"}`);
            setRefreshTrigger(p => p + 1);
          } else {
            setDecodedJwt(null);
            setOutputResult("");
            setTextError("Invalid JWT token format.");
          }
        } 
        
        else if (activeTool === "html-escape") {
          const escaped = SecurityEngine.encodeHtml(inputValue, {
            mode: settings.htmlEncodeReservedOnly ? "reserved" : "everything",
            format: settings.htmlEncodeFormat
          });
          setOutputResult(escaped);
        } 
        
        else if (activeTool === "html-unescape") {
          const unescaped = SecurityEngine.decodeHtml(inputValue);
          setOutputResult(unescaped);
        } 
        
        else if (activeTool === "hash-sha512") {
          if (selectedFile) {
            // Hashing local uploaded file
            setFileProgress(0);
            const hash = await SecurityEngine.hashFileSha512(
              selectedFile,
              (pct) => setFileProgress(pct),
              settings.hashUppercase ? "hex" : "hex", // default hex
              settings.hashUppercase
            );
            setOutputResult(hash);
            addSecurityHistoryItem(activeTool, selectedFile.name, hash);
            setRefreshTrigger(p => p + 1);
          } else {
            const hash = await SecurityEngine.hashTextSha512(
              inputValue,
              "hex",
              settings.hashUppercase
            );
            setOutputResult(hash);
          }
        } 
        
        else if (activeTool === "bcrypt-generator") {
          setBcryptProgress(0);
          const salt = SecurityEngine.generateSalt(settings.bcryptRounds);
          const res = await SecurityEngine.hashBcrypt(inputValue, salt, (prog) => {
            setBcryptProgress(prog);
          });
          setBcryptProgress(-1);
          setOutputResult(res.hash);
          addSecurityHistoryItem(activeTool, inputValue, res.hash);
          setRefreshTrigger(p => p + 1);
        }

        const endTime = performance.now();
        setCalcTimeMs(endTime - startTime);

        // Auto copy result if config enabled
        if (settings.autoCopyResult && outputResult) {
          navigator.clipboard.writeText(outputResult);
        }

      } catch (err: any) {
        setTextError(err.message || "Calculation failed.");
        setBcryptProgress(-1);
      }
    }, 450);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [inputValue, selectedFile, activeTool, settings]);

  // Handle password generation
  const triggerGeneratePassword = () => {
    const opts = {
      length: genOptions.length,
      includeUpper: genOptions.includeUpper,
      includeLower: genOptions.includeLower,
      includeNumbers: genOptions.includeNumbers,
      includeSymbols: genOptions.includeSymbols,
      excludeSimilar: genOptions.excludeSimilar,
      excludeAmbiguous: genOptions.excludeAmbiguous,
      passphraseWordsCount: genOptions.usePassphrase ? settings.passwordGeneratorWords : undefined
    };
    const gen = SecurityEngine.generatePassword(opts);
    handleInputChange(gen);
    toast.success("Generated cryptographically secure key.");
  };

  const handleFavoriteToggle = () => {
    if (!inputValue) return;
    const isFav = isFavoriteSecurityItem(activeTool, inputValue);
    if (isFav) {
      removeFavoriteSecurityItem(inputValue);
      toast.success("Removed input from favorites.");
    } else {
      addFavoriteSecurityItem(activeTool, `${config.name} Favorite`, inputValue);
      toast.success("Saved configuration input parameters.");
    }
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <ToolWorkspaceLayout
      tool={fullToolMeta as any}
      allTools={allTools}
      rightSidebar={
        <div className="space-y-6 w-full">
          <SecurityInspector
            toolSlug={activeTool}
            passwordAnalysis={passwordAnalysis}
            decodedJwt={decodedJwt}
            emptyInput={!inputValue && !selectedFile}
          />
          <SecurityFormula
            formula={config.formula}
            name={config.name}
            complexity={config.complexity}
          />
        </div>
      }
    >
      <div className="space-y-6 w-full select-none">
        
        {/* Settings, History, Export Side Drawers/Modals */}
        <SecuritySettings
          settings={settings}
          onChange={setSettings}
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
        />

        <SecurityHistory
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          onSelectInput={handleInputChange}
          triggerRefresh={refreshTrigger}
        />

        <SecurityFavorites
          isOpen={isFavoritesOpen}
          onClose={() => setIsFavoritesOpen(false)}
          onSelectInput={handleInputChange}
          triggerRefresh={refreshTrigger}
        />

        <SecurityExport
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
          toolSlug={activeTool}
          result={outputResult}
        />

        {/* Universal Security Toolbar */}
        <SecurityToolbar
          canUndo={stack.past.length > 0}
          canRedo={stack.future.length > 0}
          onUndo={() => setStack(prev => undoState(prev))}
          onRedo={() => setStack(prev => redoState(prev))}
          onReset={handleReset}
          onShare={handleShare}
          onToggleSettings={() => setIsSettingsOpen(!isSettingsOpen)}
          onToggleHistory={() => setIsHistoryOpen(!isHistoryOpen)}
          onToggleFavorites={() => setIsFavoritesOpen(!isFavoritesOpen)}
          onToggleExport={() => setIsExportOpen(true)}
          isHistoryOpen={isHistoryOpen}
          isFavoritesOpen={isFavoritesOpen}
          isSettingsOpen={isSettingsOpen}
        />

        {/* Operational Split Canvas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          
          {/* Input Panel */}
          <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-4">
            <SecurityInput
              toolSlug={activeTool}
              value={inputValue}
              onChange={handleInputChange}
              onFileSelect={(file) => setSelectedFile(file)}
              selectedFile={selectedFile}
              onClearFile={() => setSelectedFile(null)}
              onGeneratePassword={triggerGeneratePassword}
              error={textError}
              placeholder={
                activeTool === "password-strength" ? "Type password to analyze..." :
                activeTool === "jwt-parser" ? "Paste raw JSON Web Token (JWT) here..." :
                activeTool === "bcrypt-generator" ? "Enter plaintext password to hash..." : "Enter text input..."
              }
            />

            {/* Custom generator options drawer if password tool active */}
            {activeTool === "password-strength" && (
              <div className="p-4 border border-border/40 rounded-xl bg-muted/10 space-y-3">
                <span className="text-[10px] font-bold text-muted-foreground uppercase block">Password Generator Options</span>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={genOptions.usePassphrase}
                      onChange={(e) => setGenOptions({ ...genOptions, usePassphrase: e.target.checked })}
                      className="rounded text-primary focus:ring-primary cursor-pointer h-3.5 w-3.5"
                    />
                    <span>Passphrase Mode</span>
                  </label>
                  {!genOptions.usePassphrase && (
                    <>
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={genOptions.includeUpper}
                          onChange={(e) => setGenOptions({ ...genOptions, includeUpper: e.target.checked })}
                          className="rounded text-primary focus:ring-primary cursor-pointer h-3.5 w-3.5"
                        />
                        <span>Uppercase (A-Z)</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={genOptions.includeLower}
                          onChange={(e) => setGenOptions({ ...genOptions, includeLower: e.target.checked })}
                          className="rounded text-primary focus:ring-primary cursor-pointer h-3.5 w-3.5"
                        />
                        <span>Lowercase (a-z)</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={genOptions.includeNumbers}
                          onChange={(e) => setGenOptions({ ...genOptions, includeNumbers: e.target.checked })}
                          className="rounded text-primary focus:ring-primary cursor-pointer h-3.5 w-3.5"
                        />
                        <span>Numbers (0-9)</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={genOptions.includeSymbols}
                          onChange={(e) => setGenOptions({ ...genOptions, includeSymbols: e.target.checked })}
                          className="rounded text-primary focus:ring-primary cursor-pointer h-3.5 w-3.5"
                        />
                        <span>Symbols (!@#$)</span>
                      </label>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-border/20">
                  <span className="text-muted-foreground">{genOptions.usePassphrase ? "Diceware Words count" : "Password Length"}</span>
                  <input
                    type="range"
                    min={genOptions.usePassphrase ? 3 : 8}
                    max={genOptions.usePassphrase ? 8 : 64}
                    value={genOptions.usePassphrase ? settings.passwordGeneratorWords : genOptions.length}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (genOptions.usePassphrase) {
                        setSettings({ ...settings, passwordGeneratorWords: val });
                      } else {
                        setGenOptions({ ...genOptions, length: val });
                      }
                    }}
                    className="w-1/2 cursor-pointer"
                  />
                  <span className="font-mono font-bold text-foreground pr-1">
                    {genOptions.usePassphrase ? settings.passwordGeneratorWords : genOptions.length}
                  </span>
                </div>
              </div>
            )}
            
            {/* Actions Footer */}
            {inputValue && (
              <div className="flex justify-end pt-2">
                <button
                  onClick={handleFavoriteToggle}
                  className="px-3.5 py-1.5 rounded-lg border border-border bg-card text-xs font-bold text-muted-foreground hover:text-primary transition-all flex items-center gap-1"
                >
                  <span>Save to Favorites</span>
                </button>
              </div>
            )}
          </div>

          {/* Results Output Panel */}
          <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-4">
            
            {/* Hashing file progress */}
            {fileProgress >= 0 && (
              <div className="p-5 border border-primary/20 bg-primary/5 rounded-2xl text-center space-y-3 animate-pulse">
                <RefreshCw className="h-6 w-6 text-primary animate-spin mx-auto" />
                <div className="space-y-1">
                  <span className="text-xs font-bold text-foreground">Reading & Hashing File...</span>
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden max-w-xs mx-auto">
                    <div className="bg-primary h-full transition-all" style={{ width: `${fileProgress}%` }} />
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono">{fileProgress}% loaded</span>
                </div>
              </div>
            )}

            {/* Bcrypt rounds progress */}
            {bcryptProgress >= 0 && (
              <div className="p-5 border border-primary/20 bg-primary/5 rounded-2xl text-center space-y-3">
                <RefreshCw className="h-6 w-6 text-primary animate-spin mx-auto" />
                <div className="space-y-2">
                  <span className="text-xs font-bold text-foreground">Worker computing Blowfish key...</span>
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden max-w-xs mx-auto">
                    <div className="bg-primary h-full transition-all" style={{ width: `${bcryptProgress}%` }} />
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono">{bcryptProgress}% rounds done</span>
                  <button
                    onClick={() => {
                      cancelBcryptHash();
                      setBcryptProgress(-1);
                      toast.error("Bcrypt hash computation terminated.");
                    }}
                    className="px-3.5 py-1 rounded-lg border border-border bg-card text-xs font-bold text-red-500 hover:bg-red-500/5 transition-all mt-1"
                  >
                    Cancel Task
                  </button>
                </div>
              </div>
            )}

            {fileProgress < 0 && bcryptProgress < 0 && (
              <>
                {!outputResult && !decodedJwt ? (
                  <SecurityEmptyState />
                ) : (
                  <SecurityResult
                    toolSlug={activeTool}
                    result={outputResult}
                    decodedJwt={decodedJwt}
                    jwtVerified={jwtVerified}
                    onVerifySignature={handleVerifyJwt}
                    calcTimeMs={calcTimeMs}
                  />
                )}
              </>
            )}

          </div>

        </div>

        {/* FAQ & Examples Footer Sections */}
        <div className="grid grid-cols-1 gap-8 border-t border-border/40 pt-8">
          <SecurityExamples
            examples={config.examples}
            onSelect={handleInputChange}
          />
          <SecurityFAQ
            faqs={config.faqs}
          />
        </div>

      </div>
    </ToolWorkspaceLayout>
  );
}
