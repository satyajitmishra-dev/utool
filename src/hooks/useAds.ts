"use client";

import { useContext } from "react";
import { usePathname } from "next/navigation";
import { AdContext } from "@/context/AdContext";
import { useDevice } from "./useDevice";
import { useNetworkStatus } from "./useNetworkStatus";
import { evaluateAdRule, RuleContext } from "@/lib/ads/rules";
import { useAuth } from "./use-auth";

/**
 * Custom hook to evaluate whether an ad placement should render,
 * query details, and verify configuration status.
 */
export function useAds(placementId: string) {
  const adContext = useContext(AdContext);
  const { device } = useDevice();
  const { networkSpeed } = useNetworkStatus();
  const pathname = usePathname();
  const { membership, isAdmin } = useAuth();

  if (!adContext) {
    return {
      shouldRender: false,
      reason: "AdContext not found",
      config: null,
      isLoading: true,
    };
  }

  const { adConfig, publicConfig, isLoading, isOffline, consent, sessionStats, isAuthenticatedUser } = adContext;

  // Resolve user tier
  let userTier: RuleContext["userTier"] = "free";
  if (isAdmin) {
    userTier = "admin";
  } else if (membership.plan === "pro" && membership.active) {
    userTier = "pro";
  } else if ((membership.plan as string) === "enterprise" && membership.active) {
    userTier = "enterprise";
  }

  const effectiveConfig = publicConfig
    ? {
        ...adConfig,
        enabled: adConfig.enabled && publicConfig.settings.globalEnabled,
        emergencyKillSwitch: adConfig.emergencyKillSwitch || publicConfig.settings.emergencyKillSwitch,
        frequencyCap: publicConfig.settings.frequencyCap,
        sessionMinDelay: publicConfig.settings.sessionMinDelay,
      }
    : adConfig;

  const audienceBlocked = Boolean(
    publicConfig &&
      ((userTier === "pro" && !publicConfig.settings.showToPro) ||
        (userTier === "enterprise" && !publicConfig.settings.showToPro) ||
        (isAuthenticatedUser && userTier === "free" && !publicConfig.settings.showToLoggedIn) ||
        (!isAuthenticatedUser && !publicConfig.settings.showToGuests))
  );

  const consentBlocked = Boolean(
    publicConfig?.settings.requireConsentBeforeAds && !(consent.advertising ?? consent.gdprConsent)
  );

  const ruleContext: RuleContext = {
    userTier,
    device,
    networkSpeed,
    consent,
    sessionImpressions: sessionStats.impressions,
    sessionElapsedSeconds: sessionStats.elapsedSeconds,
    path: pathname,
  };

  const evaluation = evaluateAdRule(placementId, effectiveConfig, ruleContext);
  const shouldRender = evaluation.shouldRender && !isOffline && !audienceBlocked && !consentBlocked;

  return {
    shouldRender,
    reason: isOffline
      ? "Client is offline"
      : audienceBlocked
      ? "Disabled for current user tier"
      : consentBlocked
      ? "Waiting for advertising consent"
      : evaluation.reason,
    config: effectiveConfig,
    placementConfig: adConfig.placements[placementId] || null,
    isLoading,
    isOffline,
    consent,
  };
}
