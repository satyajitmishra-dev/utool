"use client";

import React, { useEffect, useContext } from "react";
import { AdContext, AdProviderWrapper } from "@/context/AdContext";
import { injectAdProviderScript } from "@/lib/ads/providers";
import { ConsentBanner } from "./ConsentBanner";
import { AdScriptLoader } from "./AdScriptLoader";

interface AdProviderProps {
  children: React.ReactNode;
}

function AdScriptInitializer({ children }: { children: React.ReactNode }) {
  const context = useContext(AdContext);

  // Dynamically load external scripts once the config and consent states are loaded
  useEffect(() => {
    if (!context || context.isLoading || context.isOffline || context.isPremiumUser) return;

    const { activeProvider, adsensePubId, enabled, emergencyKillSwitch } = context.adConfig;
    const globalEnabled = context.publicConfig ? context.publicConfig.settings.globalEnabled : enabled;
    const killSwitch = context.publicConfig ? context.publicConfig.settings.emergencyKillSwitch : emergencyKillSwitch;
    const requireConsent = context.publicConfig ? context.publicConfig.settings.requireConsentBeforeAds : false;
    const hasAdConsent = Boolean(context.consent.advertising ?? context.consent.gdprConsent);

    if (globalEnabled && !killSwitch && (!requireConsent || hasAdConsent)) {
      injectAdProviderScript(activeProvider, adsensePubId, context.consent);
    }
  }, [context]);

  return (
    <>
      {children}
      <AdScriptLoader />
      <ConsentBanner />
    </>
  );
}

export function AdProvider({ children }: AdProviderProps) {
  return (
    <AdProviderWrapper>
      <AdScriptInitializer>{children}</AdScriptInitializer>
    </AdProviderWrapper>
  );
}
export default AdProvider;
