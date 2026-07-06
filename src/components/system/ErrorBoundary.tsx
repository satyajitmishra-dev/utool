// src/components/system/ErrorBoundary.tsx

"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw, RotateCcw, Bug, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ error, errorInfo });
    console.error("ErrorBoundary caught an exception:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  private handleReloadPage = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  private handleDownloadDiagnostics = () => {
    if (typeof window === "undefined") return;

    const data = {
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      errorMessage: this.state.error?.message || "Unknown error",
      errorStack: this.state.error?.stack || "No stack trace available",
      componentStack: this.state.errorInfo?.componentStack || "No component stack available",
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `utool-crash-diagnostics-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="w-full min-h-[400px] flex items-center justify-center p-6 text-center animate-scale-in">
          <div className="glass-card max-w-xl p-8 rounded-3xl border border-red-500/20 bg-red-500/5 backdrop-blur-md shadow-xl flex flex-col items-center gap-6">
            
            {/* Pulsing warning icon */}
            <div className="h-16 w-16 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center text-red-500 animate-pulse">
              <AlertTriangle size={32} />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-foreground tracking-tight">
                Something went wrong
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
                The component crashed during execution. This could be due to memory limits, invalid inputs, or a rare runtime glitch.
              </p>
            </div>

            {/* Hidden technical log block */}
            {this.state.error && (
              <div className="w-full text-left bg-muted/60 border border-border/80 rounded-xl p-4 max-h-40 overflow-y-auto font-mono text-[10px] text-muted-foreground select-text">
                <span className="font-extrabold text-red-500 block mb-1">
                  Exception: {this.state.error.name} - {this.state.error.message}
                </span>
                <span className="opacity-80 block whitespace-pre-wrap">
                  {this.state.error.stack}
                </span>
              </div>
            )}

            {/* Action panel */}
            <div className="flex flex-wrap items-center justify-center gap-3 w-full">
              <Button
                onClick={this.handleReset}
                variant="primary"
                className="rounded-full px-6 py-2.5 text-xs font-bold gap-2 bg-linear-to-r from-red-500 to-rose-600 text-white"
              >
                <RotateCcw size={14} />
                Reload Component
              </Button>

              <Button
                onClick={this.handleReloadPage}
                variant="outline"
                className="rounded-full px-6 py-2.5 text-xs font-bold gap-2 border border-border"
              >
                <RefreshCw size={14} />
                Refresh Page
              </Button>

              <Button
                onClick={this.handleDownloadDiagnostics}
                variant="ghost"
                className="rounded-full px-6 py-2.5 text-xs font-bold gap-2 text-muted-foreground hover:text-foreground"
              >
                <FileText size={14} />
                Diagnostics
              </Button>
            </div>
            
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
