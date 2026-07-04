"use client";

import React, { useEffect, useState } from "react";
import { AIToolConfig, ToolInput } from "@/lib/ai/registry";
import { AIUpload } from "./AIUpload";
import { tts } from "@/lib/ai/speech";

interface AIInputProps {
  toolConfig: AIToolConfig;
  inputs: Record<string, any>;
  onInputChange: (name: string, value: any) => void;
  selectedFile: File | null;
  onFileSelect: (file: File) => void;
  onFileClear: () => void;
  uploadProgress?: number;
  loading?: boolean;
}

export function AIInput({
  toolConfig,
  inputs,
  onInputChange,
  selectedFile,
  onFileSelect,
  onFileClear,
  uploadProgress = 0,
  loading = false
}: AIInputProps) {
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Dynamically load speechSynthesis voices for TTS select dropdown
  useEffect(() => {
    if (toolConfig.id !== "text-to-speech") return;
    
    const loadVoices = () => {
      const voices = tts.getVoices();
      setBrowserVoices(voices);
      // Pre-select default voice if none set
      if (voices.length > 0 && !inputs.voice) {
        onInputChange("voice", voices[0].name);
      }
    };

    loadVoices();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [toolConfig.id, inputs.voice, onInputChange]);

  const renderInputField = (input: ToolInput) => {
    const value = inputs[input.name] ?? (input.default || "");

    switch (input.type) {
      case "textarea":
        return (
          <div key={input.name} className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {input.label}
            </label>
            <textarea
              value={value}
              onChange={(e) => onInputChange(input.name, e.target.value)}
              placeholder={input.placeholder}
              disabled={loading}
              rows={5}
              className="w-full p-3.5 border border-border bg-card rounded-2xl text-xs focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 resize-none leading-relaxed transition-all"
            />
          </div>
        );

      case "text":
        return (
          <div key={input.name} className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {input.label}
            </label>
            <input
              type="text"
              value={value}
              onChange={(e) => onInputChange(input.name, e.target.value)}
              placeholder={input.placeholder}
              disabled={loading}
              className="w-full p-3.5 border border-border bg-card rounded-xl text-xs focus:outline-none focus:border-primary transition-all"
            />
          </div>
        );

      case "select":
        // Overwrite options list if it's the TTS Voice selector
        const options =
          input.name === "voice" && toolConfig.id === "text-to-speech"
            ? browserVoices.map((v) => ({ label: `${v.name} (${v.lang})`, value: v.name }))
            : input.options || [];

        return (
          <div key={input.name} className="space-y-1.5 flex-1 min-w-[120px]">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {input.label}
            </label>
            <select
              value={value}
              onChange={(e) => onInputChange(input.name, e.target.value)}
              disabled={loading}
              className="w-full p-3.5 border border-border bg-card rounded-xl text-xs focus:outline-none focus:border-primary font-semibold transition-all"
            >
              {options.length === 0 ? (
                <option value="">No voices available</option>
              ) : (
                options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))
              )}
            </select>
          </div>
        );

      case "slider":
        return (
          <div key={input.name} className="space-y-1.5 flex-1 min-w-[120px]">
            <div className="flex justify-between text-xs font-semibold text-muted-foreground">
              <span>{input.label}</span>
              <span className="text-foreground">{value}</span>
            </div>
            <input
              type="range"
              min={input.min ?? 0}
              max={input.max ?? 1}
              step={input.step ?? 0.1}
              value={value}
              onChange={(e) => onInputChange(input.name, parseFloat(e.target.value))}
              disabled={loading}
              className="w-full h-1 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
            />
          </div>
        );

      case "checkbox":
        return (
          <div key={input.name} className="flex items-center gap-2.5 py-1">
            <input
              type="checkbox"
              id={input.name}
              checked={!!value}
              onChange={(e) => onInputChange(input.name, e.target.checked)}
              disabled={loading}
              className="h-4 w-4 border-border rounded text-primary focus:ring-primary/20 accent-primary"
            />
            <label htmlFor={input.name} className="text-xs font-bold text-muted-foreground cursor-pointer">
              {input.label}
            </label>
          </div>
        );

      case "file":
        return (
          <AIUpload
            key={input.name}
            supportedTypes={toolConfig.supportedUploads}
            onFileSelect={onFileSelect}
            onClear={onFileClear}
            selectedFile={selectedFile}
            progress={uploadProgress}
            loading={loading}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {toolConfig.inputs.map((input) => renderInputField(input))}
    </div>
  );
}
