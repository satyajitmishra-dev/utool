"use client";

import React from "react";
import { Sliders } from "lucide-react";

interface AISettingsProps {
  temperature: number;
  setTemperature: (v: number) => void;
  topP: number;
  setTopP: (v: number) => void;
  maxTokens: number;
  setMaxTokens: (v: number) => void;
  systemPrompt: string;
  setSystemPrompt: (v: string) => void;
}

export function AISettings({
  temperature,
  setTemperature,
  topP,
  setTopP,
  maxTokens,
  setMaxTokens,
  systemPrompt,
  setSystemPrompt
}: AISettingsProps) {
  return (
    <div className="space-y-4 p-4.5 border border-border bg-muted/20 rounded-2xl">
      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
        <Sliders className="h-4 w-4 text-primary" />
        <span>Advanced Model Parameters</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Temperature (Creativity) */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-muted-foreground">
            <span>Creativity (Temperature)</span>
            <span className="text-foreground">{temperature.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-full h-1 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
          />
          <div className="flex justify-between text-[9px] text-muted-foreground">
            <span>Deterministic</span>
            <span>Highly Creative</span>
          </div>
        </div>

        {/* Top P */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-muted-foreground">
            <span>Top P (Nucleus Sampling)</span>
            <span className="text-foreground">{topP.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={topP}
            onChange={(e) => setTopP(parseFloat(e.target.value))}
            className="w-full h-1 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
          />
          <div className="flex justify-between text-[9px] text-muted-foreground">
            <span>Precise</span>
            <span>Dynamic</span>
          </div>
        </div>

        {/* Max Tokens */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-muted-foreground">
            Max Generation Tokens
          </label>
          <select
            value={maxTokens}
            onChange={(e) => setMaxTokens(parseInt(e.target.value))}
            className="w-full p-2.5 text-xs border border-border bg-card rounded-xl focus:outline-none focus:border-primary font-semibold"
          >
            <option value="512">512 tokens (Shorter)</option>
            <option value="1024">1,024 tokens (Standard)</option>
            <option value="2048">2,048 tokens (Longer)</option>
            <option value="4096">4,096 tokens (Maximum)</option>
          </select>
        </div>
      </div>

      {/* System Prompt Override */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground">
          System Prompt Override (Instructional Context)
        </label>
        <textarea
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="System instruction that dictates AI behaviors..."
          rows={3}
          className="w-full p-3 text-xs border border-border bg-card rounded-xl focus:outline-none focus:border-primary resize-none leading-relaxed"
        />
      </div>
    </div>
  );
}
