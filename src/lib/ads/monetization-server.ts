import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { DEFAULT_GLOBAL_AD_CONFIG } from "./config";
import { AD_POLICY_FORBIDDEN_PATHS, DEFAULT_ADSENSE_PUB_ID, normalizeAdSenseClientId } from "./constants";
import {
  ManagedAdNetworkDoc,
  ManagedAdPlacement,
  ManagedAdSettings,
  PublicAdPlacement,
  PublicMonetizationConfig,
  SafeManagedAdNetwork,
} from "./monetization-types";
import { parseExternalScriptTag } from "./script-validator";
import { isQuotaExceededError, toISOStringSafe } from "@/lib/admin/helpers";

const PUBLIC_CONFIG_TTL_MS = 60_000;
const QUOTA_FALLBACK_TTL_MS = 30_000;

interface MonetizationRuntimeCache {
  initDone: boolean;
  initPromise: Promise<void> | null;
  publicConfig: PublicMonetizationConfig | null;
  publicConfigExpiresAt: number;
}

const globalForMonetization = globalThis as typeof globalThis & {
  __utoolMonetizationCache?: MonetizationRuntimeCache;
};

function getCache(): MonetizationRuntimeCache {
  if (!globalForMonetization.__utoolMonetizationCache) {
    globalForMonetization.__utoolMonetizationCache = {
      initDone: false,
      initPromise: null,
      publicConfig: null,
      publicConfigExpiresAt: 0,
    };
  }
  return globalForMonetization.__utoolMonetizationCache;
}

export function invalidatePublicMonetizationCache(): void {
  const cache = getCache();
  cache.publicConfig = null;
  cache.publicConfigExpiresAt = 0;
}

function buildDisabledPublicConfig(now = new Date()): PublicMonetizationConfig {
  return {
    settings: {
      globalEnabled: false,
      emergencyKillSwitch: true,
      showToGuests: false,
      showToLoggedIn: false,
      showToPro: false,
      requireConsentBeforeAds: true,
      frequencyCap: DEFAULT_GLOBAL_AD_CONFIG.frequencyCap,
      sessionMinDelay: DEFAULT_GLOBAL_AD_CONFIG.sessionMinDelay,
      excludedRoutes: DEFAULT_EXCLUDED_ROUTES,
    },
    networks: [],
    placements: [],
    generatedAt: now.toISOString(),
  };
}

export const DEFAULT_EXCLUDED_ROUTES = [
  ...AD_POLICY_FORBIDDEN_PATHS,
  "/processing",
  "/results",
];

export const DEFAULT_MANAGED_AD_SETTINGS: ManagedAdSettings = {
  globalEnabled: DEFAULT_GLOBAL_AD_CONFIG.enabled,
  emergencyKillSwitch: DEFAULT_GLOBAL_AD_CONFIG.emergencyKillSwitch,
  showToGuests: true,
  showToLoggedIn: true,
  showToPro: false,
  requireConsentBeforeAds: true,
  frequencyCap: DEFAULT_GLOBAL_AD_CONFIG.frequencyCap,
  sessionMinDelay: DEFAULT_GLOBAL_AD_CONFIG.sessionMinDelay,
  excludedRoutes: DEFAULT_EXCLUDED_ROUTES,
  syncEnabled: false,
  syncIntervalHours: 6,
  lastSyncedAt: null,
  lastSyncStatus: "never",
  lastSyncError: null,
  updatedAt: null,
  updatedBy: null,
};

/** Exact initial Adsterra placements supplied by the user — all DISABLED by default. */
export const INITIAL_ADSTERRA_PLACEMENTS: Omit<ManagedAdPlacement, "createdAt" | "updatedAt" | "updatedBy">[] = [
  {
    id: "adsterra-popunder-1",
    name: "Popunder_1",
    placementId: "32964373",
    networkId: "adsterra",
    format: "popunder",
    scriptCode: '<script data-cfasync="false" src="https://abscloud.org/1/4ce605e82fa8f2f1307b97f95c7da3f8"></script>',
    destinationUrl: "",
    targetRoutes: ["/", "/blog/*", "/tools/*"],
    excludedRoutes: DEFAULT_EXCLUDED_ROUTES,
    devices: { desktop: true, mobile: true, tablet: true },
    position: "body-end",
    priority: 10,
    status: "disabled",
    startAt: null,
    endAt: null,
    requiresApprovalConfirmed: false,
    notes: "Imported Adsterra Popunder placement for utool.in (ID: 32964373). Keep disabled until approved & tested.",
    version: 1,
  },
  {
    id: "adsterra-smartlink-1",
    name: "Smartlink_1",
    placementId: "32964374",
    networkId: "adsterra",
    format: "smartlink",
    scriptCode: "",
    destinationUrl: "https://araplhn.org/4/3141244ae54f84dfb4799ab42c5d5b40",
    targetRoutes: ["/blog/*", "/tools/*"],
    excludedRoutes: DEFAULT_EXCLUDED_ROUTES,
    devices: { desktop: true, mobile: true, tablet: true },
    position: "sponsored-link",
    priority: 20,
    status: "disabled",
    startAt: null,
    endAt: null,
    requiresApprovalConfirmed: false,
    notes: "Imported Adsterra Smartlink URL for utool.in (ID: 32964374). Renders strictly as an explicitly labeled Sponsored Link — never replaces tool/download buttons.",
    version: 1,
  },
  {
    id: "adsterra-socialbar-1",
    name: "SocialBar_1",
    placementId: "32964375",
    networkId: "adsterra",
    format: "social-bar",
    scriptCode: '<script data-cfasync="false" src="https://bauval.org/14/f283400236000905acd45f98eeb8950a"></script>',
    destinationUrl: "",
    targetRoutes: ["/", "/blog/*"],
    excludedRoutes: DEFAULT_EXCLUDED_ROUTES,
    devices: { desktop: true, mobile: true, tablet: true },
    position: "body-end",
    priority: 15,
    status: "disabled",
    startAt: null,
    endAt: null,
    requiresApprovalConfirmed: false,
    notes: "Imported Adsterra Social Bar placement for utool.in (ID: 32964375). Keep disabled until approved & tested.",
    version: 1,
  },
];

export function stripNetworkSecrets(doc: ManagedAdNetworkDoc): SafeManagedAdNetwork {
  const { encryptedApiKey, ...safe } = doc;
  return {
    ...safe,
    hasApiKey: Boolean(encryptedApiKey || doc.hasApiKey),
  };
}

/**
 * Idempotently migrates legacy `settings/adConfig` into `ad_settings/global`, `ad_networks`,
 * and `ad_placements` (including the 3 exact disabled Adsterra placements).
 * Never overwrites existing customized records!
 */
export async function ensureMonetizationInitialized(actor = "system-migration"): Promise<void> {
  if (!adminDb) return;
  const cache = getCache();
  if (cache.initDone) return;
  if (cache.initPromise) return cache.initPromise;

  cache.initPromise = runMonetizationInitialization(actor)
    .then(() => {
      cache.initDone = true;
    })
    .finally(() => {
      cache.initPromise = null;
    });

  return cache.initPromise;
}

async function runMonetizationInitialization(actor: string): Promise<void> {

  const settingsRef = adminDb.collection("ad_settings").doc("global");
  const legacyRef = adminDb.collection("settings").doc("adConfig");
  const [settingsSnap, legacySnap] = await Promise.all([
    settingsRef.get(),
    legacyRef.get(),
  ]);

  const legacyData = legacySnap.exists ? (legacySnap.data() as Record<string, any>) : null;
  const pubId = normalizeAdSenseClientId(legacyData?.adsensePubId || DEFAULT_ADSENSE_PUB_ID);

  const batch = adminDb.batch();
  let writes = 0;

  if (!settingsSnap.exists) {
    batch.set(settingsRef, {
      ...DEFAULT_MANAGED_AD_SETTINGS,
      globalEnabled: legacyData?.enabled ?? DEFAULT_MANAGED_AD_SETTINGS.globalEnabled,
      emergencyKillSwitch: legacyData?.emergencyKillSwitch ?? DEFAULT_MANAGED_AD_SETTINGS.emergencyKillSwitch,
      frequencyCap: Number(legacyData?.frequencyCap ?? DEFAULT_MANAGED_AD_SETTINGS.frequencyCap),
      sessionMinDelay: Number(legacyData?.sessionMinDelay ?? DEFAULT_MANAGED_AD_SETTINGS.sessionMinDelay),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actor,
    });
    writes++;
  }

  // Ensure AdSense & Adsterra networks exist (never overwrite existing)
  const adsenseRef = adminDb.collection("ad_networks").doc("adsense");
  const adsterraRef = adminDb.collection("ad_networks").doc("adsterra");
  const [adsenseSnap, adsterraSnap] = await Promise.all([adsenseRef.get(), adsterraRef.get()]);

  if (!adsenseSnap.exists) {
    batch.set(adsenseRef, {
      id: "adsense",
      slug: "adsense",
      name: "Google AdSense",
      enabled: legacyData ? legacyData.activeProvider === "adsense" || legacyData.enabled !== false : true,
      publisherId: pubId,
      integrationStatus: "active",
      websiteDomain: "utool.in",
      settings: {
        allowedHosts: ["pagead2.googlesyndication.com", "doubleclick.net", "googleadservices.com"],
        notes: "Migrated from existing UTool AdSense integration.",
      },
      encryptedApiKey: null,
      hasApiKey: false,
      apiKeyMasked: null,
      apiKeyUpdatedAt: null,
      lastTestAt: null,
      lastTestStatus: null,
      lastTestMessage: null,
      isSystemNetwork: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    writes++;
  }

  if (!adsterraSnap.exists) {
    batch.set(adsterraRef, {
      id: "adsterra",
      slug: "adsterra",
      name: "Adsterra",
      enabled: false,
      publisherId: "utool.in",
      integrationStatus: "pending",
      websiteDomain: "utool.in",
      settings: {
        apiBaseUrl: "https://api3.adsterratools.com/publisher",
        allowedHosts: ["abscloud.org", "bauval.org", "araplhn.org"],
        notes: "Disabled by default. Activate only after confirming placement approval and testing AdSense coexistence.",
      },
      encryptedApiKey: null,
      hasApiKey: false,
      apiKeyMasked: null,
      apiKeyUpdatedAt: null,
      lastTestAt: null,
      lastTestStatus: null,
      lastTestMessage: null,
      isSystemNetwork: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    writes++;
  }

  // Ensure the 3 exact Adsterra placements exist (never overwrite!)
  for (const pl of INITIAL_ADSTERRA_PLACEMENTS) {
    const plRef = adminDb.collection("ad_placements").doc(pl.id);
    const snap = await plRef.get();
    if (!snap.exists) {
      batch.set(plRef, {
        ...pl,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: actor,
      });
      writes++;
    }
  }

  // Migrate legacy AdSense placements once (never overwrite!)
  const legacyPlacements = {
    ...DEFAULT_GLOBAL_AD_CONFIG.placements,
    ...(legacyData?.placements || {}),
  };
  for (const [key, lp] of Object.entries(legacyPlacements)) {
    const docId = `adsense-${key}`;
    const plRef = adminDb.collection("ad_placements").doc(docId);
    const snap = await plRef.get();
    if (!snap.exists) {
      const l = lp as any;
      const isNative = l.sizes?.desktop === "native" || l.sizes?.mobile === "native";
      const pos = key.startsWith("home")
        ? "below-hero"
        : key.startsWith("blog")
        ? "blog-inline"
        : key === "sidebar-desktop"
        ? "tool-sidebar"
        : "tool-below";

      batch.set(plRef, {
        id: docId,
        name: l.name || key,
        placementId: key,
        networkId: "adsense",
        format: isNative ? "native" : "banner",
        scriptCode: "",
        destinationUrl: "",
        targetRoutes: key.startsWith("home")
          ? ["/"]
          : key.startsWith("blog")
          ? ["/blog/*"]
          : ["/tools/*"],
        excludedRoutes: DEFAULT_EXCLUDED_ROUTES,
        devices: l.devices || { desktop: true, mobile: true, tablet: true },
        position: pos,
        priority: 50,
        status: l.enabled ? "active" : "disabled",
        startAt: null,
        endAt: null,
        requiresApprovalConfirmed: true,
        adUnitId: l.adUnitId || "",
        sizes: l.sizes || { mobile: "auto", tablet: "auto", desktop: "auto" },
        notes: "Migrated from legacy settings/adConfig.",
        version: 1,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: actor,
      });
      writes++;
    }
  }

  if (writes > 0) {
    await batch.commit();
  }
}

export async function getManagedAdSettings(): Promise<ManagedAdSettings> {
  if (!adminDb) return DEFAULT_MANAGED_AD_SETTINGS;
  const snap = await adminDb.collection("ad_settings").doc("global").get();
  if (!snap.exists) return DEFAULT_MANAGED_AD_SETTINGS;
  const d = snap.data() || {};
  return {
    ...DEFAULT_MANAGED_AD_SETTINGS,
    ...d,
    excludedRoutes: Array.isArray(d.excludedRoutes) ? d.excludedRoutes : DEFAULT_EXCLUDED_ROUTES,
    updatedAt: toISOStringSafe(d.updatedAt),
    lastSyncedAt: toISOStringSafe(d.lastSyncedAt),
  };
}

export async function getManagedAdNetworks(): Promise<ManagedAdNetworkDoc[]> {
  if (!adminDb) return [];
  const snap = await adminDb.collection("ad_networks").get();
  return snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      slug: d.slug || "custom",
      name: d.name || doc.id,
      enabled: Boolean(d.enabled),
      publisherId: d.publisherId || "",
      integrationStatus: d.integrationStatus || "pending",
      websiteDomain: d.websiteDomain || "utool.in",
      settings: d.settings || {},
      encryptedApiKey: d.encryptedApiKey || null,
      hasApiKey: Boolean(d.encryptedApiKey || d.hasApiKey),
      apiKeyMasked: d.apiKeyMasked || null,
      apiKeyUpdatedAt: toISOStringSafe(d.apiKeyUpdatedAt),
      lastTestAt: toISOStringSafe(d.lastTestAt),
      lastTestStatus: d.lastTestStatus || null,
      lastTestMessage: d.lastTestMessage || null,
      isSystemNetwork: Boolean(d.isSystemNetwork),
      createdAt: toISOStringSafe(d.createdAt),
      updatedAt: toISOStringSafe(d.updatedAt),
    };
  });
}

export async function getManagedAdPlacements(): Promise<ManagedAdPlacement[]> {
  if (!adminDb) return [];
  const snap = await adminDb.collection("ad_placements").get();
  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        name: d.name || doc.id,
        placementId: d.placementId || doc.id,
        networkId: d.networkId || "custom",
        format: d.format || "banner",
        scriptCode: d.scriptCode || "",
        destinationUrl: d.destinationUrl || "",
        draftScriptCode: d.draftScriptCode,
        draftDestinationUrl: d.draftDestinationUrl,
        targetRoutes: Array.isArray(d.targetRoutes) ? d.targetRoutes : ["*"],
        excludedRoutes: Array.isArray(d.excludedRoutes) ? d.excludedRoutes : DEFAULT_EXCLUDED_ROUTES,
        devices: d.devices || { desktop: true, mobile: true, tablet: true },
        position: d.position || "tool-below",
        priority: Number(d.priority) || 50,
        status: d.status || "disabled",
        startAt: toISOStringSafe(d.startAt),
        endAt: toISOStringSafe(d.endAt),
        requiresApprovalConfirmed: Boolean(d.requiresApprovalConfirmed),
        adUnitId: d.adUnitId || "",
        sizes: d.sizes,
        notes: d.notes || "",
        version: Number(d.version) || 1,
        createdAt: toISOStringSafe(d.createdAt),
        updatedAt: toISOStringSafe(d.updatedAt),
        updatedBy: d.updatedBy || null,
      } as ManagedAdPlacement;
    })
    .sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
}

/**
 * Returns ONLY sanitized, active, public-safe configuration for public pages.
 * Never returns secrets, drafts, or disabled placements.
 */
export async function getPublicMonetizationConfig(): Promise<PublicMonetizationConfig> {
  const now = new Date();
  const cache = getCache();
  if (cache.publicConfig && Date.now() < cache.publicConfigExpiresAt) {
    return cache.publicConfig;
  }

  if (!adminDb) {
    return buildDisabledPublicConfig(now);
  }

  let settings: ManagedAdSettings;
  let networks: ManagedAdNetworkDoc[];
  let placements: ManagedAdPlacement[];
  try {
    [settings, networks, placements] = await Promise.all([
      getManagedAdSettings(),
      getManagedAdNetworks(),
      getManagedAdPlacements(),
    ]);
  } catch (err) {
    if (isQuotaExceededError(err)) {
      console.warn("[getPublicMonetizationConfig] Firestore quota exceeded — serving cached/disabled fallback config.");
      const fallback = cache.publicConfig || buildDisabledPublicConfig(now);
      cache.publicConfig = fallback;
      cache.publicConfigExpiresAt = Date.now() + QUOTA_FALLBACK_TTL_MS;
      return fallback;
    }
    throw err;
  }

  const activeNetworks = networks.filter((n) => n.enabled);
  const networkById = new Map(activeNetworks.map((n) => [n.id, n]));

  const activePlacements: PublicAdPlacement[] = [];
  if (settings.globalEnabled && !settings.emergencyKillSwitch) {
    for (const p of placements) {
      if (p.status !== "active") continue;
      const network = networkById.get(p.networkId);
      if (!network) continue;

      if (p.startAt && new Date(p.startAt) > now) continue;
      if (p.endAt && new Date(p.endAt) < now) continue;

      const parsedScript = p.scriptCode ? parseExternalScriptTag(p.scriptCode) : null;
      const isSmartlink = p.format === "smartlink";
      const safeUrl = isSmartlink && p.destinationUrl.startsWith("https://") ? p.destinationUrl : null;

      // Require confirmed approval for disruptive formats
      if ((p.format === "popunder" || p.format === "social-bar" || p.format === "smartlink") && !p.requiresApprovalConfirmed) {
        continue;
      }

      activePlacements.push({
        id: p.id,
        name: p.name,
        placementId: p.placementId,
        networkId: p.networkId,
        networkSlug: network.slug,
        format: p.format,
        position: p.position,
        priority: p.priority,
        targetRoutes: p.targetRoutes,
        excludedRoutes: p.excludedRoutes,
        devices: p.devices,
        startAt: p.startAt,
        endAt: p.endAt,
        parsedScript,
        destinationUrl: safeUrl,
        adUnitId: p.adUnitId,
        sizes: p.sizes,
      });
    }
  }

  const result: PublicMonetizationConfig = {
    settings: {
      globalEnabled: settings.globalEnabled,
      emergencyKillSwitch: settings.emergencyKillSwitch,
      showToGuests: settings.showToGuests,
      showToLoggedIn: settings.showToLoggedIn,
      showToPro: settings.showToPro,
      requireConsentBeforeAds: settings.requireConsentBeforeAds,
      frequencyCap: settings.frequencyCap,
      sessionMinDelay: settings.sessionMinDelay,
      excludedRoutes: settings.excludedRoutes,
    },
    networks: activeNetworks.map((n) => ({
      id: n.id,
      slug: n.slug,
      publisherId: n.publisherId,
      enabled: n.enabled,
    })),
    placements: activePlacements,
    generatedAt: now.toISOString(),
  };

  cache.publicConfig = result;
  cache.publicConfigExpiresAt = Date.now() + PUBLIC_CONFIG_TTL_MS;
  return result;
}
