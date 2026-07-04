"use client";

import React from "react";
import { AlertTriangle, RefreshCw, Sparkles, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AIErrorProps {
  error: string;
  onRetry?: () => void;
}

export function AIError({ error, onRetry }: AIErrorProps) {
  const isOffline = error.includes("OFFLINE");
  const isQuota = error.includes("QUOTA_EXCEEDED");
  const isRateLimit = error.includes("RATE_LIMITED");

  let title = "Generation Error";
  let description = error;
  let actionLabel = "Try Again";
  let icon = <AlertTriangle className="h-6 w-6 text-error" />;

  if (isOffline) {
    title = "You are Offline";
    description = "Your internet connection is missing. UTool will auto-save your draft, and you can generate once you reconnect.";
    icon = <WifiOff className="h-6 w-6 text-muted-foreground" />;
  } else if (isQuota) {
    title = "Credits Limit Reached";
    description = "You have exhausted your current free AI credits tier. Upgrade to UTool PRO for unlimited access, advanced models, and faster outputs.";
    actionLabel = "Upgrade to PRO";
    icon = <Sparkles className="h-6 w-6 text-warning" />;
  } else if (isRateLimit) {
    title = "Too Many Requests";
    description = "You are hitting standard rate limits. Please wait 30 seconds before sending another generation request.";
  }

  return (
    <div className="p-6 border border-error/20 bg-error/5 rounded-2xl flex flex-col md:flex-row items-start gap-4">
      <div className="p-3 bg-card border border-border rounded-xl shadow-xs">
        {icon}
      </div>

      <div className="flex-1 space-y-1">
        <h4 className="font-bold text-foreground text-[15px]">{title}</h4>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        
        {onRetry && (
          <div className="pt-3 flex gap-2">
            <Button 
              variant={isQuota ? "premium" : "outline"} 
              size="sm" 
              onClick={onRetry}
            >
              {isQuota ? null : <RefreshCw className="h-3.5 w-3.5 mr-1" />}
              {actionLabel}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
