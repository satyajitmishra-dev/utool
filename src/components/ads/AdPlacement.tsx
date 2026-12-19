"use client";

import React, { useContext } from "react";
import { usePathname } from "next/navigation";
import { AdContext } from "@/context/AdContext";
import { useDevice } from "@/hooks/useDevice";
import { isPlacementEligibleForRoute, isPlacementWithinSchedule } from "@/lib/ads/route-matcher";
import { AdRenderer } from "./AdRenderer";
import { AdErrorBoundary } from "./AdErrorBoundary";

interface AdPlacementProps {
  position: "below-hero" | "between-sections" | "category-inline" | "blog-inline" | "tool-below" | "tool-sidebar" | "sponsored-link";
  className?: string;
}

/**
 * Route-, device-, audience-, schedule-, and consent-aware public placement container
 * for centrally managed placements (e.g. explicitly labeled Smartlink placements).
 */
export function AdPlacement({ position, className }: AdPlacementProps) {
  const context = useContext(AdContext);
  const pathname = usePathname();
  const { device } = useDevice();

  if (!context || context.isOffline || !context.publicConfig) return null;

  const { settings, placements, networks } = context.publicConfig;
  if (!settings.globalEnabled || settings.emergencyKillSwitch) return null;

  if (context.isPremiumUser && !settings.showToPro) return null;
  if (context.isAuthenticatedUser && !context.isPremiumUser && !settings.showToLoggedIn) return null;
  if (!context.isAuthenticatedUser && !settings.showToGuests) return null;

  const hasAdConsent = Boolean(context.consent.advertising ?? context.consent.gdprConsent);
  if (settings.requireConsentBeforeAds && !hasAdConsent) return null;

  const matching = placements
    .filter((p) => p.position === position && p.format === "smartlink")
    .filter((p) => p.devices[device])
    .filter((p) => isPlacementWithinSchedule(p.startAt, p.endAt))
    .filter((p) => isPlacementEligibleForRoute(pathname, p.targetRoutes, p.excludedRoutes, settings.excludedRoutes))
    .sort((a, b) => a.priority - b.priority);

  if (matching.length === 0) return null;

  const active = matching[0];
  const network = networks.find((n) => n.id === active.networkId);

  return (
    <div className={className}>
      <AdErrorBoundary placementId={active.placementId} fallback={null}>
        <AdRenderer placement={active} publisherId={network?.publisherId} />
      </AdErrorBoundary>
    </div>
  );
}
