"use client";

import React from "react";
import { AlertCircle, XCircle, RefreshCw, HelpCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface ImageErrorProps {
  title?: string;
  message: string;
  recoveryAdvice?: string;
  expectedFormat?: string;
  receivedFormat?: string;
  onDismiss?: () => void;
  onRetry?: () => void;
}

export function ImageError({
  title = "File Validation Error",
  message,
  recoveryAdvice,
  expectedFormat,
  receivedFormat,
  onDismiss,
  onRetry,
}: ImageErrorProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="w-full rounded-2xl border border-destructive/30 bg-destructive/5 p-5 md:p-6 text-foreground shadow-lg backdrop-blur-xl transition-all duration-300 animate-in fade-in slide-in-from-top-2"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 rounded-xl bg-destructive/10 p-2.5 text-destructive mt-0.5">
            <XCircle className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-base md:text-lg text-foreground flex items-center gap-2">
              {title}
            </h3>
            
            <p className="text-sm md:text-base text-muted-foreground font-medium">
              {message}
            </p>

            {(expectedFormat || receivedFormat) && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold">
                {expectedFormat && (
                  <Badge variant="outline" className="bg-background/80 border-primary/20 text-primary px-2.5 py-1">
                    Expected: {expectedFormat.toUpperCase()}
                  </Badge>
                )}
                {expectedFormat && receivedFormat && (
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
                )}
                {receivedFormat && (
                  <Badge variant="outline" className="bg-destructive/10 border-destructive/20 text-destructive px-2.5 py-1">
                    Received: {receivedFormat.toUpperCase()}
                  </Badge>
                )}
              </div>
            )}

            {recoveryAdvice && (
              <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-background/60 p-3 text-xs md:text-sm text-foreground/90 border border-border/40">
                <HelpCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>{recoveryAdvice}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2">
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="gap-1.5 text-xs font-semibold hover:bg-background/80"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try Again
            </Button>
          )}
          {onDismiss && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onDismiss}
              className="text-muted-foreground hover:text-foreground h-8 w-8 p-0 rounded-full"
              aria-label="Dismiss error message"
            >
              <span className="sr-only">Dismiss</span>
              ✕
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
