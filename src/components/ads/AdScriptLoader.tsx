"use client";

import { useEffect, useContext, useRef } from "react";
import { usePathname } from "next/navigation";
import { AdContext } from "@/context/AdContext";
import { useDevice } from "@/hooks/useDevice";
import { isPlacementEligibleForRoute, isPlacementWithinSchedule } from "@/lib/ads/route-matcher";
import { logAdEvent } from "@/lib/ads/analytics";

const LOADED_SCRIPT_SRCS = new Set<string>();

/**
 * Idempotent global script loader for approved external ad formats (e.g., Adsterra Popunder, Social Bar).
 * Strictly enforces:
 * - Global ads ON and emergencyKillSwitch OFF
 * - User audience rules (guest / logged-in / pro)
 * - Consent enforcement when requireConsentBeforeAds is true
 * - Route targeting and exclusion lists
 * - Device visibility
 * - Schedule windows
 * - Zero duplicate script injection across React renders & Next.js navigation
 */
export function AdScriptLoader() {
  const context = useContext(AdContext);
  const pathname = usePathname();
  const { device } = useDevice();
  const loggedAttemptsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window === "undefined" || !context || context.isOffline) return;

    const publicCfg = context.publicConfig;
    if (!publicCfg) return;

    const { settings, placements } = publicCfg;
    if (!settings.globalEnabled || settings.emergencyKillSwitch) return;

    // Audience eligibility
    if (context.isPremiumUser && !settings.showToPro) return;
    if (context.isAuthenticatedUser && !context.isPremiumUser && !settings.showToLoggedIn) return;
    if (!context.isAuthenticatedUser && !settings.showToGuests) return;

    // Consent check: block non-essential ad scripts before required advertising consent
    const hasAdConsent = Boolean(context.consent.advertising ?? context.consent.gdprConsent);
    if (settings.requireConsentBeforeAds && !hasAdConsent) {
      return;
    }

    const scriptPlacements = placements.filter(
      (p) =>
        (p.format === "popunder" || p.format === "social-bar" || p.format === "custom-script") &&
        Boolean(p.parsedScript?.src)
    );

    for (const pl of scriptPlacements) {
      const parsed = pl.parsedScript;
      if (!parsed || !parsed.src) continue;
      if (!parsed.src.startsWith("https://")) continue;

      if (!pl.devices[device]) continue;
      if (!isPlacementWithinSchedule(pl.startAt, pl.endAt)) continue;
      if (!isPlacementEligibleForRoute(pathname, pl.targetRoutes, pl.excludedRoutes, settings.excludedRoutes)) {
        continue;
      }

      // Duplicate prevention across renders & SPA route transitions
      const domId = `utool-managed-ad-${pl.id}`;
      if (
        LOADED_SCRIPT_SRCS.has(parsed.src) ||
        document.getElementById(domId) ||
        document.querySelector(`script[src="${parsed.src}"]`)
      ) {
        continue;
      }

      LOADED_SCRIPT_SRCS.add(parsed.src);

      if (!loggedAttemptsRef.current.has(pl.id)) {
        loggedAttemptsRef.current.add(pl.id);
        logAdEvent({
          eventType: "script_attempt",
          placementId: pl.placementId,
          provider: pl.networkSlug === "adsterra" ? "custom" : (pl.networkSlug as any) || "custom",
          path: pathname,
          device,
          networkSpeed: context.networkSpeed,
        }).catch(() => {});
      }

      const script = document.createElement("script");
      script.id = domId;
      script.src = parsed.src;
      script.async = true;
      script.setAttribute("data-utool-ad-placement", pl.id);
      if (parsed.dataCfAsync !== undefined) {
        script.setAttribute("data-cfasync", parsed.dataCfAsync);
      }
      if (parsed.crossOrigin) {
        script.crossOrigin = parsed.crossOrigin;
      }
      Object.entries(parsed.attributes || {}).forEach(([k, v]) => {
        if (k.toLowerCase() !== "src" && k.toLowerCase() !== "data-cfasync" && k.toLowerCase() !== "crossorigin") {
          script.setAttribute(k, v);
        }
      });

      script.onerror = () => {
        logAdEvent({
          eventType: "script_failed",
          placementId: pl.placementId,
          provider: pl.networkSlug === "adsterra" ? "custom" : (pl.networkSlug as any) || "custom",
          path: pathname,
          device,
          networkSpeed: context.networkSpeed,
          errorMessage: `Failed to load script host (${new URL(parsed.src).hostname})`,
        }).catch(() => {});
      };

      document.body.appendChild(script);
    }
  }, [context, pathname, device]);

  return null;
}
