"use client";

import React from "react";
import { ExternalLink } from "lucide-react";
import type { PublicAdPlacement } from "@/lib/ads/monetization-types";
import { ResponsiveAd } from "./ResponsiveAd";

interface AdRendererProps {
  placement: PublicAdPlacement;
  publisherId?: string;
  testAds?: boolean;
  onLoaded?: () => void;
  onFailed?: (msg: string) => void;
}

/**
 * Network-adapter dispatcher for inline public placements.
 * - AdSense uses the preserved `ResponsiveAd` component.
 * - Smartlink renders strictly as an explicitly labeled Sponsored external link (NEVER disguised as a tool button).
 * - Global script formats (Popunder, Social Bar) are handled solely by `AdScriptLoader`.
 */
export function AdRenderer({
  placement,
  publisherId = "",
  testAds = false,
  onLoaded,
  onFailed,
}: AdRendererProps) {
  if (placement.format === "smartlink" && placement.destinationUrl) {
    return (
      <div className="w-full max-w-xl mx-auto rounded-2xl border border-border bg-card/60 px-4 py-3 flex items-center justify-between gap-3 text-xs">
        <div className="min-w-0">
          <span className="inline-block text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground mr-2">
            Sponsored Link
          </span>
          <span className="text-muted-foreground">External partner offer (opens in a new tab)</span>
        </div>
        <a
          href={placement.destinationUrl}
          target="_blank"
          rel="sponsored noopener noreferrer"
          className="inline-flex items-center gap-1 font-bold text-primary hover:underline shrink-0"
        >
          Visit Partner <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  if (placement.networkSlug === "adsense") {
    return (
      <ResponsiveAd
        placementConfig={{
          id: placement.placementId,
          name: placement.name,
          enabled: true,
          devices: placement.devices,
          sizes: placement.sizes || { mobile: "auto", tablet: "auto", desktop: "auto" },
          adUnitId: placement.adUnitId,
        }}
        publisherId={publisherId}
        testAds={testAds}
        onAdLoaded={onLoaded || (() => {})}
        onAdFailed={onFailed || (() => {})}
      />
    );
  }

  return null;
}
