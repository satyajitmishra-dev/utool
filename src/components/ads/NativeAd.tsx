"use client";

import React, { useEffect } from "react";
import { AdPlacementConfig } from "@/lib/ads/types";
import { pushAdSenseEvent } from "@/lib/ads/providers";
import { isRealAdSenseSlotId, normalizeAdSenseClientId } from "@/lib/ads/constants";

interface NativeAdProps {
  placementConfig: AdPlacementConfig;
  publisherId: string;
  testAds: boolean;
  onAdLoaded: () => void;
  onAdFailed: (msg: string) => void;
}

export function NativeAd({
  placementConfig,
  publisherId,
  testAds,
  onAdLoaded,
  onAdFailed,
}: NativeAdProps) {
  const hasRealSlot = !testAds && isRealAdSenseSlotId(placementConfig.adUnitId);
  const clientId = normalizeAdSenseClientId(publisherId);

  useEffect(() => {
    if (!hasRealSlot) return;
    try {
      pushAdSenseEvent();
      onAdLoaded();
    } catch (err: any) {
      onAdFailed(err?.message || "Native Ad push error");
    }
  }, [hasRealSlot, onAdLoaded, onAdFailed]);

  // Never render fake "Sponsored Feature" cards with unconfigured slot IDs.
  if (!hasRealSlot) {
    return null;
  }

  return (
    <div className="w-full overflow-hidden min-h-[160px]">
      <ins
        className="adsbygoogle"
        style={{ display: "block", textAlign: "center" }}
        data-ad-layout="in-article"
        data-ad-format="fluid"
        data-ad-client={clientId}
        data-ad-slot={placementConfig.adUnitId}
      />
    </div>
  );
}
export default NativeAd;
