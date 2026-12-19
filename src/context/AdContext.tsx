"use client";

import React, { createContext, useState, useEffect, useRef, useCallback } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/config/firebase";
import { useAuth } from "@/hooks/use-auth";
import { GlobalAdConfig, UserConsent } from "../lib/ads/types";
import { PublicMonetizationConfig } from "../lib/ads/monetization-types";
import { DEFAULT_GLOBAL_AD_CONFIG } from "../lib/ads/config";
import { AD_STORAGE_KEYS } from "../lib/ads/constants";
import { getNetworkSpeed, loadUserConsent, saveUserConsent } from "../lib/ads/utils";

interface SessionStats {
  impressions: number;
  clicks: number;
  elapsedSeconds: number;
}

interface AdContextType {
  adConfig: GlobalAdConfig;
  publicConfig: PublicMonetizationConfig | null;
  isLoading: boolean;
  isOffline: boolean;
  networkSpeed: "slow-3g" | "fast-3g" | "4g" | "5g-fast" | "unknown";
  isPremiumUser: boolean;
  isAuthenticatedUser: boolean;
  consent: UserConsent;
  consentManagerOpen: boolean;
  openConsentManager: () => void;
  closeConsentManager: () => void;
  sessionStats: SessionStats;
  setConsent: (consent: UserConsent) => void;
  withdrawConsent: () => void;
  incrementImpressions: () => void;
  incrementClicks: () => void;
  refreshConfig: () => Promise<void>;
}

export const AdContext = createContext<AdContextType | undefined>(undefined);

export function AdProviderWrapper({ children }: { children: React.ReactNode }) {
  const { user, membership, isAdmin } = useAuth();
  const [adConfig, setAdConfig] = useState<GlobalAdConfig>(DEFAULT_GLOBAL_AD_CONFIG);
  const [publicConfig, setPublicConfig] = useState<PublicMonetizationConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [networkSpeed, setNetworkSpeed] = useState<ReturnType<typeof getNetworkSpeed>>("unknown");
  const [consent, setConsentState] = useState<UserConsent>({
    gdprConsent: false,
    ccpaConsent: false,
    saved: false,
    essential: true,
    analytics: false,
    advertising: false,
    personalizedAds: false,
  });
  const [consentManagerOpen, setConsentManagerOpen] = useState(false);
  const [sessionStats, setSessionStats] = useState<SessionStats>({ impressions: 0, clicks: 0, elapsedSeconds: 0 });
  const sessionTimerRef = useRef<NodeJS.Timeout | null>(null);

  const isAuthenticatedUser = Boolean(user);
  const isPremiumUser = membership.plan === "pro" || (membership.active && membership.plan !== "free") || isAdmin;

  // Fetch centralized sanitized public monetization config (never contains secrets/drafts/disabled placements)
  const fetchPublicConfig = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.onLine) return;
    try {
      const res = await fetch("/api/ads/public-config", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as PublicMonetizationConfig;
      if (data && data.settings && Array.isArray(data.placements)) {
        setPublicConfig(data);
      }
    } catch {
      // Non-fatal: fall back to legacy `settings/adConfig` listener
    }
  }, []);

  // 1. Legacy Firestore config listener (preserved for backward compatibility)
  useEffect(() => {
    setIsLoading(true);
    const docRef = doc(db, "settings", "adConfig");

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const dbData = snapshot.data() as Partial<GlobalAdConfig>;
          setAdConfig({
            ...DEFAULT_GLOBAL_AD_CONFIG,
            ...dbData,
            placements: {
              ...DEFAULT_GLOBAL_AD_CONFIG.placements,
              ...(dbData.placements || {}),
            },
          });
        } else {
          setAdConfig(DEFAULT_GLOBAL_AD_CONFIG);
        }
        setIsLoading(false);
      },
      (error: any) => {
        if (error?.code === "permission-denied" || error?.message?.toLowerCase().includes("permission")) {
          console.warn("[Ad System] Firestore configuration listener permission denied. Using defaults.");
        }
        setAdConfig(DEFAULT_GLOBAL_AD_CONFIG);
        setIsLoading(false);
      }
    );

    fetchPublicConfig();

    return () => unsubscribe();
  }, [fetchPublicConfig]);

  // 2. Setup Debug Mode globally on window
  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as any).__UTOOL_AD_DEBUG__ = adConfig.debugMode || adConfig.testAds;
    }
  }, [adConfig.debugMode, adConfig.testAds]);

  // 3. Monitor Network Status & Speed
  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateNetwork = () => {
      setIsOffline(!navigator.onLine);
      setNetworkSpeed(getNetworkSpeed());
    };

    updateNetwork();
    window.addEventListener("online", updateNetwork);
    window.addEventListener("offline", updateNetwork);

    const conn =
      (navigator as any).connection ||
      (navigator as any).mozConnection ||
      (navigator as any).webkitConnection;
    if (conn) conn.addEventListener("change", updateNetwork);

    return () => {
      window.removeEventListener("online", updateNetwork);
      window.removeEventListener("offline", updateNetwork);
      if (conn) conn.removeEventListener("change", updateNetwork);
    };
  }, []);

  // 4. Load User Consent
  useEffect(() => {
    setConsentState(loadUserConsent());
  }, []);

  const handleSetConsent = (newConsent: UserConsent) => {
    const normalized: UserConsent = {
      ...newConsent,
      essential: true,
      analytics: newConsent.analytics ?? Boolean(newConsent.gdprConsent),
      advertising: newConsent.advertising ?? Boolean(newConsent.gdprConsent),
      personalizedAds: newConsent.personalizedAds ?? Boolean(newConsent.gdprConsent && newConsent.ccpaConsent),
      updatedAt: new Date().toISOString(),
    };
    setConsentState(normalized);
    saveUserConsent(normalized);
    setConsentManagerOpen(false);
  };

  const withdrawConsent = () => {
    handleSetConsent({
      gdprConsent: false,
      ccpaConsent: false,
      essential: true,
      analytics: false,
      advertising: false,
      personalizedAds: false,
      saved: true,
    });
  };

  // 5. Manage Session Timings and Frequency caps
  useEffect(() => {
    if (typeof window === "undefined") return;

    const now = Date.now();
    let startStr = sessionStorage.getItem(AD_STORAGE_KEYS.SESSION_START);
    if (!startStr) {
      sessionStorage.setItem(AD_STORAGE_KEYS.SESSION_START, now.toString());
      startStr = now.toString();
    }

    const sessionStart = parseInt(startStr, 10);
    const initialElapsed = (now - sessionStart) / 1000;

    const impsStr = sessionStorage.getItem(AD_STORAGE_KEYS.SESSION_IMPRESSIONS);
    const imps = impsStr ? parseInt(impsStr, 10) : 0;

    setSessionStats({
      impressions: imps,
      clicks: 0,
      elapsedSeconds: initialElapsed,
    });

    sessionTimerRef.current = setInterval(() => {
      setSessionStats((prev) => ({
        ...prev,
        elapsedSeconds: (Date.now() - sessionStart) / 1000,
      }));
    }, 1000);

    return () => {
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
    };
  }, []);

  const incrementImpressions = () => {
    setSessionStats((prev) => {
      const updated = prev.impressions + 1;
      sessionStorage.setItem(AD_STORAGE_KEYS.SESSION_IMPRESSIONS, updated.toString());
      return { ...prev, impressions: updated };
    });
  };

  const incrementClicks = () => {
    setSessionStats((prev) => ({ ...prev, clicks: prev.clicks + 1 }));
  };

  const refreshConfig = async () => {
    await fetchPublicConfig();
    setAdConfig((prev) => ({ ...prev }));
  };

  const value: AdContextType = {
    adConfig,
    publicConfig,
    isLoading,
    isOffline,
    networkSpeed,
    isPremiumUser,
    isAuthenticatedUser,
    consent,
    consentManagerOpen,
    openConsentManager: () => setConsentManagerOpen(true),
    closeConsentManager: () => setConsentManagerOpen(false),
    sessionStats,
    setConsent: handleSetConsent,
    withdrawConsent,
    incrementImpressions,
    incrementClicks,
    refreshConfig,
  };

  return <AdContext.Provider value={value}>{children}</AdContext.Provider>;
}
