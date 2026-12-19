"use client";

import React, { useContext, useEffect, useState } from "react";
import { AdContext } from "@/context/AdContext";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ShieldCheck, X, Cookie, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ConsentBanner() {
  const context = useContext(AdContext);
  const [visible, setVisible] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [advertisingEnabled, setAdvertisingEnabled] = useState(false);
  const [personalizedEnabled, setPersonalizedEnabled] = useState(false);

  useEffect(() => {
    if (!context) return;
    if (context.consentManagerOpen) {
      setAnalyticsEnabled(Boolean(context.consent.analytics));
      setAdvertisingEnabled(Boolean(context.consent.advertising));
      setPersonalizedEnabled(Boolean(context.consent.personalizedAds));
      setShowCustomize(true);
      setVisible(true);
      return;
    }
    if (!context.consent.saved && !context.isPremiumUser) {
      const timer = setTimeout(() => setVisible(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [context]);

  if (!context || !visible) return null;

  const closeBanner = () => {
    setVisible(false);
    setShowCustomize(false);
    context.closeConsentManager();
  };

  const handleAcceptAll = () => {
    context.setConsent({
      gdprConsent: true,
      ccpaConsent: true,
      essential: true,
      analytics: true,
      advertising: true,
      personalizedAds: true,
      saved: true,
    });
    closeBanner();
  };

  const handleDeclineAll = () => {
    context.setConsent({
      gdprConsent: false,
      ccpaConsent: false,
      essential: true,
      analytics: false,
      advertising: false,
      personalizedAds: false,
      saved: true,
    });
    closeBanner();
  };

  const handleSaveCustom = () => {
    context.setConsent({
      gdprConsent: analyticsEnabled || advertisingEnabled,
      ccpaConsent: personalizedEnabled,
      essential: true,
      analytics: analyticsEnabled,
      advertising: advertisingEnabled,
      personalizedAds: advertisingEnabled && personalizedEnabled,
      saved: true,
    });
    closeBanner();
  };

  return (
    <AnimatePresence>
      <div className="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:max-w-md z-[9999]">
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          className="rounded-3xl border border-border bg-card/95 p-6 shadow-2xl backdrop-blur-xl relative overflow-hidden"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary">
              <Cookie className="h-5 w-5" />
            </div>

            <div className="space-y-2 flex-1">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-foreground">Privacy &amp; Cookie Settings</h4>
                <button
                  onClick={closeBanner}
                  className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Close consent banner"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Essential storage stays active for sign-in and preferences. Non-essential analytics and advertising scripts wait for your choice. Read our{" "}
                <Link href="/privacy" className="text-primary underline">Privacy Policy</Link> and{" "}
                <Link href="/cookies" className="text-primary underline">Cookies Policy</Link>.
              </p>
            </div>
          </div>

          {showCustomize && (
            <div className="mt-4 pt-4 border-t border-border space-y-2.5 text-xs">
              <label className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Essential Cookies</span>
                <span className="text-[10px] font-bold uppercase text-emerald-500">Always On</span>
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-foreground">Analytics Consent</span>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-foreground">Advertising Scripts</span>
                <input
                  type="checkbox"
                  checked={advertisingEnabled}
                  onChange={(e) => {
                    setAdvertisingEnabled(e.target.checked);
                    if (!e.target.checked) setPersonalizedEnabled(false);
                  }}
                  className="h-4 w-4 accent-primary"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className={`font-semibold ${advertisingEnabled ? "text-foreground" : "text-muted-foreground"}`}>
                  Personalized Advertising
                </span>
                <input
                  type="checkbox"
                  disabled={!advertisingEnabled}
                  checked={advertisingEnabled && personalizedEnabled}
                  onChange={(e) => setPersonalizedEnabled(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Button onClick={handleDeclineAll} variant="outline" size="sm" className="flex-1 h-9 rounded-xl text-xs font-semibold">
              Essential Only
            </Button>
            {showCustomize ? (
              <Button onClick={handleSaveCustom} variant="primary" size="sm" className="flex-1 h-9 rounded-xl text-xs font-semibold">
                Save Choices
              </Button>
            ) : (
              <Button
                onClick={() => setShowCustomize(true)}
                variant="outline"
                size="sm"
                className="h-9 rounded-xl text-xs font-semibold px-3"
                title="Customize"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button
              onClick={handleAcceptAll}
              variant="primary"
              size="sm"
              className="flex-1 h-9 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <ShieldCheck className="h-4 w-4" /> Accept All
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
