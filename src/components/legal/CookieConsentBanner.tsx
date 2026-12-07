"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AD_STORAGE_KEYS } from "@/lib/ads/constants";
import { Cookie, X } from "lucide-react";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(AD_STORAGE_KEYS.CONSENT);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const saveChoice = (personalizedAds: boolean) => {
    try {
      localStorage.setItem(
        AD_STORAGE_KEYS.CONSENT,
        JSON.stringify({
          analytics: true,
          ads: personalizedAds,
          updatedAt: new Date().toISOString(),
        })
      );
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 rounded-2xl border border-border bg-card/95 backdrop-blur-md p-4 shadow-xl space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-foreground">
          <Cookie className="h-4 w-4 text-primary shrink-0" />
          <span>Cookie &amp; Privacy Preferences</span>
        </div>
        <button
          type="button"
          onClick={() => saveChoice(false)}
          aria-label="Close cookie banner"
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="text-[11px] text-muted-foreground leading-relaxed">
        UTool uses essential cookies for sign-in and preferences, plus analytics and Google AdSense cookies on eligible pages. Read our{" "}
        <Link href="/cookies" className="text-primary hover:underline font-semibold">
          Cookies Policy
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="text-primary hover:underline font-semibold">
          Privacy Policy
        </Link>.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => saveChoice(true)}
          className="rounded-xl bg-primary px-3.5 py-1.5 text-[11px] font-bold text-primary-foreground hover:opacity-90 transition cursor-pointer"
        >
          Accept All
        </button>
        <button
          type="button"
          onClick={() => saveChoice(false)}
          className="rounded-xl border border-border bg-background px-3.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted transition cursor-pointer"
        >
          Essential Only
        </button>
      </div>
    </div>
  );
}
