"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { QuotaStatus, QuotaResourceType } from "./quota-types";
import { quota } from "./quota-engine";
import { fetchQuotaFromServer } from "./quota-service";
import { cacheQuotaStatus, getCachedQuotaStatus } from "./quota-storage";
import { toast } from "sonner";

interface QuotaContextType {
  status: QuotaStatus;
  loading: boolean;
  isOnline: boolean;
  refresh: () => Promise<void>;
  showLimitModal: boolean;
  setShowLimitModal: (show: boolean) => void;
  limitModalToolSlug: string | null;
  setLimitModalToolSlug: (slug: string | null) => void;
  checkQuota: (toolSlug: string) => Promise<boolean>;
  consumeUsage: (toolSlug: string, success: boolean, executionTime: number) => Promise<any>;
  canUse: (toolSlug: string) => boolean;
  isUnlimited: (toolSlug: string) => boolean;
}

const QuotaContext = createContext<QuotaContextType | undefined>(undefined);

export function QuotaProvider({ children }: { children: React.ReactNode }) {
  const { user, authInitializing } = useAuth();
  const [status, setStatus] = useState<QuotaStatus>(() => quota.getStatus());
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [limitModalToolSlug, setLimitModalToolSlug] = useState<string | null>(null);

  // Keep track of warned thresholds to avoid double toast alerts in a single session
  const [warnedThresholds, setWarnedThresholds] = useState<Record<string, { [key: number]: boolean }>>({});

  // 1. Refresh function
  const refresh = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (!window.navigator.onLine) {
      setLoading(false);
      return;
    }

    try {
      const serverStatus = await fetchQuotaFromServer();
      setStatus(serverStatus);
      cacheQuotaStatus(serverStatus);
      quota.notifyListeners(serverStatus);
    } catch (err) {
      console.warn("[Quota Provider] Failed to sync quota with server, using local cache:", err);
      // Fallback to cache
      const cached = getCachedQuotaStatus();
      if (cached) setStatus(cached);
    } finally {
      setLoading(false);
    }
  }, []);

  // 2. Pre-flight check wrapper (includes showing the limit modal on failure)
  const checkQuota = useCallback(
    async (toolSlug: string): Promise<boolean> => {
      try {
        await quota.check(toolSlug);
        return true;
      } catch (err: any) {
        if (err.code === "QUOTA_EXCEEDED") {
          setLimitModalToolSlug(toolSlug);
          setShowLimitModal(true);
        } else {
          toast.error(err.message || "Quota verification failed.");
        }
        return false;
      }
    },
    []
  );

  // 3. Post-execution consumption wrapper
  const consumeUsage = useCallback(
    async (toolSlug: string, success: boolean, executionTime: number): Promise<any> => {
      try {
        const result = await quota.consume(toolSlug, { success, executionTime });
        // Re-read local status to sync react state
        const currentStatus = quota.getStatus();
        setStatus(currentStatus);
        
        // Evaluate threshold warnings on consumption
        if (success) {
          const costObj = quota.getCost(toolSlug, currentStatus);
          const balance = currentStatus.balances[costObj.resource];
          if (balance && !balance.unlimited && balance.limit !== "unlimited") {
            const limitVal = Number(balance.limit);
            const usedVal = balance.used;
            const percentage = (usedVal / limitVal) * 100;
            const remaining = limitVal - usedVal;

            const resName = costObj.resource === "ai_credits" ? "AI Credits" : "Daily Uses";

            // Trigger warnings
            if (percentage >= 100) {
              setLimitModalToolSlug(toolSlug);
              setShowLimitModal(true);
            } else if (percentage >= 90) {
              const warned = warnedThresholds[costObj.resource]?.[90];
              if (!warned) {
                toast.warning(`Warning: You have used 90% of your ${resName}. Only ${remaining} left today.`);
                setWarnedThresholds((prev) => ({
                  ...prev,
                  [costObj.resource]: { ...prev[costObj.resource], 90: true },
                }));
              }
            } else if (percentage >= 80) {
              const warned = warnedThresholds[costObj.resource]?.[80];
              if (!warned) {
                toast.warning(`Warning: You have used 80% of your ${resName}. Only ${remaining} left today.`);
                setWarnedThresholds((prev) => ({
                  ...prev,
                  [costObj.resource]: { ...prev[costObj.resource], 80: true },
                }));
              }
            }
          }
        }

        return result;
      } catch (err: any) {
        console.error("[Quota Hook] Consume failed:", err);
        toast.error(err.message || "Failed to record tool usage.");
        throw err;
      }
    },
    [warnedThresholds]
  );

  // Sync state on user profile or auth change
  useEffect(() => {
    if (authInitializing) return;
    setLoading(true);
    refresh();

    // Subscribe to engine local changes for tab syncing
    const unsubscribe = quota.subscribe((newStatus) => {
      setStatus(newStatus);
    });

    return () => unsubscribe();
  }, [user, authInitializing, refresh]);

  // Online / Offline tracking
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = () => {
      setIsOnline(true);
      toast.success("You are back online. Usage syncing restored.");
      refresh();
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.error("You are offline. Logged-in quota tools are temporarily disabled.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    setIsOnline(window.navigator.onLine);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refresh]);

  const canUse = useCallback((toolSlug: string) => quota.canUse(toolSlug), []);
  const isUnlimited = useCallback((toolSlug: string) => quota.isUnlimited(toolSlug), []);

  return (
    <QuotaContext.Provider
      value={{
        status,
        loading,
        isOnline,
        refresh,
        showLimitModal,
        setShowLimitModal,
        limitModalToolSlug,
        setLimitModalToolSlug,
        checkQuota,
        consumeUsage,
        canUse,
        isUnlimited,
      }}
    >
      {children}
    </QuotaContext.Provider>
  );
}

export function useQuota() {
  const context = useContext(QuotaContext);
  if (!context) {
    throw new Error("useQuota must be used within a QuotaProvider");
  }
  return context;
}
