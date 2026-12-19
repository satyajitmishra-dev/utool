"use client";

import React, { useEffect } from "react";
import { AdPlacementConfig } from "@/lib/ads/types";
import { pushAdSenseEvent } from "@/lib/ads/providers";
import { isRealAdSenseSlotId, normalizeAdSenseClientId } from "@/lib/ads/constants";
import { getReservationClasses } from "@/lib/ads/sizes";
import { cn } from "@/utils/cn";

interface AdBannerProps {
  size: string;
  placementConfig: AdPlacementConfig;
  publisherId: string;
  testAds: boolean;
  onAdLoaded: () => void;
  onAdFailed: (msg: string) => void;
}

export function AdBanner({
  size,
  placementConfig,
  publisherId,
  testAds,
  onAdLoaded,
  onAdFailed,
}: AdBannerProps) {
  const isAuto = size === "auto";
  const hasRealSlot = !testAds && isRealAdSenseSlotId(placementConfig.adUnitId);
  const clientId = normalizeAdSenseClientId(publisherId);

  useEffect(() => {
    if (!hasRealSlot) return;
    try {
      pushAdSenseEvent();
      onAdLoaded();
    } catch (err: any) {
      onAdFailed(err?.message || "AdSense push error");
    }
  }, [hasRealSlot, onAdLoaded, onAdFailed]);

  // Do not render fake "Test Ad Unit" boxes or invalid non-numeric AdSense slots.
  // Until numeric manual slot IDs are configured in Admin / Firestore, Google Auto Ads handles delivery.
  if (!hasRealSlot) {
    return null;
  }

  const [w, h] = !isAuto ? size.split("x") : ["100%", "auto"];
  const reservationClass = getReservationClasses(size);

  return (
    <div className={cn("overflow-hidden flex items-center justify-center", reservationClass)}>
      <ins
        className="adsbygoogle"
        style={{
          display: isAuto ? "block" : "inline-block",
          width: isAuto ? "100%" : `${w}px`,
          height: isAuto ? "auto" : `${h}px`,
        }}
        data-ad-client={clientId}
        data-ad-slot={placementConfig.adUnitId}
        data-ad-format={isAuto ? "auto" : undefined}
        data-full-width-responsive={isAuto ? "true" : undefined}
      />
    </div>
  );
}
export default AdBanner;
