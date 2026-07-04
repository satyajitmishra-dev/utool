import { useCallback, useMemo } from "react";
import { useQuota } from "@/lib/quota/quota-hooks";
import { ToolLimitStatus } from "@/types/pdf";

export function useToolLimit() {
  const { 
    status, 
    loading: quotaLoading, 
    refresh, 
    checkQuota, 
    consumeUsage 
  } = useQuota();

  // Map new multi-resource balances map to the legacy single-counter structure
  const limitStatus = useMemo((): ToolLimitStatus => {
    const dailyBal = status.balances.daily_uses || { used: 0, limit: 5, unlimited: false, resetAt: null };
    const isUnlimited = dailyBal.unlimited || dailyBal.limit === "unlimited";
    
    return {
      count: dailyBal.used,
      max: isUnlimited ? 99999 : Number(dailyBal.limit),
      isLimited: isUnlimited ? false : dailyBal.used >= Number(dailyBal.limit),
      loading: quotaLoading,
      tier: (status.tier === "pro" || status.tier === "enterprise") ? status.tier : "free",
      resetAt: dailyBal.resetAt ? new Date(dailyBal.resetAt) : null,
    };
  }, [status, quotaLoading]);

  /**
   * Legacy checkLimit wrapper
   */
  const checkLimitBeforeAction = useCallback(async (): Promise<boolean> => {
    // Default to a daily uses check
    return await checkQuota("daily-uses-legacy");
  }, [checkQuota]);

  /**
   * Legacy recordUsage wrapper
   */
  const recordUsageEvent = useCallback(
    async (
      toolId: string,
      status: "success" | "failed",
      errorMessage?: string | null
    ) => {
      // Map to new consumeUsage
      return await consumeUsage(toolId, status === "success", 0);
    },
    [consumeUsage]
  );

  return {
    limitStatus,
    loading: quotaLoading || limitStatus.loading,
    refresh,
    checkLimit: checkLimitBeforeAction,
    recordUsage: recordUsageEvent,
  };
}
