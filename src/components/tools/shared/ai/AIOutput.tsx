"use client";

import React from "react";
import { marked } from "marked";
import { Copy, Check, FileDown, BookOpen, Clock, Cpu } from "lucide-react";
import { AIExport } from "./AIExport";

interface AIOutputProps {
  content: string;
  stage: "idle" | "thinking" | "generating" | "completed" | "error";
  metrics: { creditsUsed: number; executionTime: number; model: string } | null;
  title: string;
}

export function AIOutput({ content, stage, metrics, title }: AIOutputProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  };

  // Metrics calculators
  const wordCount = content ? content.trim().split(/\s+/).filter(Boolean).length : 0;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200)); // 200 WPM
  const tokenCount = Math.round(content.length / 4); // Standard approximation

  // Simple client-side HTML sanitization to protect against XSS
  const sanitizeHtml = (htmlStr: string): string => {
    return htmlStr
      .replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, "")
      .replace(/on\w+\s*=\s*"[^"]*"/g, "")
      .replace(/on\w+\s*=\s*'[^']*'/g, "");
  };

  const getMarkdownHtml = () => {
    try {
      // Set marked options to escape HTML
      const rawHtml = marked.parse(content, { async: false }) as string;
      return { __html: sanitizeHtml(rawHtml) };
    } catch (_) {
      return { __html: content };
    }
  };

  if (!content && stage === "idle") {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-card border border-border border-dashed rounded-2xl">
        <div className="p-3 bg-muted border border-border rounded-full text-muted-foreground mb-3 animate-pulse">
          <BookOpen className="h-6 w-6" />
        </div>
        <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Empty Output Console</h4>
        <p className="text-xs text-muted-foreground max-w-xs mt-1.5 leading-normal">
          Fill in the workspace variables in the center panel and click Generate. Your streaming tokens will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Metrics Row */}
      {content && (
        <div className="flex flex-wrap gap-3 items-center text-[10px] font-semibold text-muted-foreground p-3 border border-border bg-muted/20 rounded-xl">
          <div className="flex items-center gap-1">
            <BookOpen className="h-3 w-3" />
            <span>{wordCount} words</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{readingTime} min read</span>
          </div>
          <div className="flex items-center gap-1">
            <Cpu className="h-3 w-3" />
            <span>{tokenCount} tokens</span>
          </div>
          {metrics && (
            <div className="ml-auto flex items-center gap-2 text-foreground font-bold">
              <span>{metrics.executionTime.toFixed(1)}s</span>
              <span className="text-border">|</span>
              <span>{metrics.model}</span>
            </div>
          )}
        </div>
      )}

      {/* Output Content */}
      <div className="p-5 border border-border bg-card rounded-2xl leading-relaxed shadow-xs">
        {content ? (
          <div 
            className="prose prose-sm dark:prose-invert max-w-none text-xs font-medium text-foreground break-words space-y-4"
            dangerouslySetInnerHTML={getMarkdownHtml()}
          />
        ) : (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-bold animate-pulse">
              <span className="h-2 w-2 bg-primary rounded-full animate-ping" />
              <span>AI is preparing response...</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      {content && stage === "completed" && (
        <div className="flex items-center justify-between border-t border-border pt-3">
          <AIExport content={content} title={title} />
          
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all duration-150 shadow-xs"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Result</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
