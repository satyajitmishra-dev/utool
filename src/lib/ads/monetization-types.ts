import type { EncryptedSecret } from "./encryption";

export type ManagedNetworkSlug = "adsense" | "adsterra" | "admanager" | "medianet" | "custom";

export type ManagedAdFormat =
  | "banner"
  | "native"
  | "popunder"
  | "smartlink"
  | "social-bar"
  | "custom-script";

export type PlacementStatus = "draft" | "pending_config" | "active" | "paused" | "disabled";

export type PlacementPosition =
  | "head"
  | "body-end"
  | "below-hero"
  | "between-sections"
  | "category-inline"
  | "blog-inline"
  | "tool-below"
  | "tool-sidebar"
  | "sponsored-link";

export interface ManagedAdSettings {
  globalEnabled: boolean;
  emergencyKillSwitch: boolean;
  showToGuests: boolean;
  showToLoggedIn: boolean;
  showToPro: boolean;
  requireConsentBeforeAds: boolean;
  frequencyCap: number;
  sessionMinDelay: number;
  excludedRoutes: string[];
  syncEnabled: boolean;
  syncIntervalHours: number;
  lastSyncedAt: string | null;
  lastSyncStatus: "ok" | "error" | "never";
  lastSyncError: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface ManagedAdNetworkDoc {
  id: string;
  slug: ManagedNetworkSlug;
  name: string;
  enabled: boolean;
  publisherId: string;
  integrationStatus: "active" | "pending" | "disabled" | "error";
  websiteDomain: string;
  settings: {
    apiBaseUrl?: string;
    domainId?: string;
    allowedHosts?: string[];
    notes?: string;
  };
  encryptedApiKey?: EncryptedSecret | null;
  hasApiKey: boolean;
  apiKeyMasked: string | null;
  apiKeyUpdatedAt: string | null;
  lastTestAt: string | null;
  lastTestStatus: "ok" | "error" | null;
  lastTestMessage: string | null;
  isSystemNetwork?: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

/** Public-safe view returned to admin browser (NEVER contains encryptedApiKey). */
export type SafeManagedAdNetwork = Omit<ManagedAdNetworkDoc, "encryptedApiKey">;

export interface ManagedAdPlacement {
  id: string;
  name: string;
  placementId: string;
  networkId: string;
  format: ManagedAdFormat;
  scriptCode: string;
  destinationUrl: string;
  draftScriptCode?: string;
  draftDestinationUrl?: string;
  targetRoutes: string[];
  excludedRoutes: string[];
  devices: {
    desktop: boolean;
    mobile: boolean;
    tablet: boolean;
  };
  position: PlacementPosition;
  priority: number;
  status: PlacementStatus;
  startAt: string | null;
  endAt: string | null;
  requiresApprovalConfirmed: boolean;
  adUnitId?: string;
  sizes?: {
    mobile: string;
    tablet: string;
    desktop: string;
  };
  notes: string;
  version: number;
  createdAt: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface ParsedScriptDescriptor {
  src: string;
  async: boolean;
  defer: boolean;
  dataCfAsync?: string;
  crossOrigin?: string;
  attributes: Record<string, string>;
}

export interface PublicAdPlacement {
  id: string;
  name: string;
  placementId: string;
  networkId: string;
  networkSlug: string;
  format: ManagedAdFormat;
  position: PlacementPosition;
  priority: number;
  targetRoutes: string[];
  excludedRoutes: string[];
  devices: {
    desktop: boolean;
    mobile: boolean;
    tablet: boolean;
  };
  startAt: string | null;
  endAt: string | null;
  parsedScript: ParsedScriptDescriptor | null;
  destinationUrl: string | null;
  adUnitId?: string;
  sizes?: {
    mobile: string;
    tablet: string;
    desktop: string;
  };
}

export interface PublicMonetizationConfig {
  settings: {
    globalEnabled: boolean;
    emergencyKillSwitch: boolean;
    showToGuests: boolean;
    showToLoggedIn: boolean;
    showToPro: boolean;
    requireConsentBeforeAds: boolean;
    frequencyCap: number;
    sessionMinDelay: number;
    excludedRoutes: string[];
  };
  networks: {
    id: string;
    slug: string;
    publisherId: string;
    enabled: boolean;
  }[];
  placements: PublicAdPlacement[];
  generatedAt: string;
}

export interface ProviderAnalyticsRecord {
  id: string;
  networkId: string;
  date: string; // YYYY-MM-DD
  placementId: string;
  country: string;
  impressions: number;
  clicks: number;
  ctr: number;
  cpm: number;
  revenue: number;
  currency: string;
  source: "adsterra_api";
  syncedAt: string;
}

export interface ProviderAnalyticsSummary {
  hasProviderData: boolean;
  impressions: number;
  clicks: number;
  ctr: number;
  cpm: number;
  revenue: number;
  currency: string;
  byDate: { date: string; impressions: number; clicks: number; revenue: number; cpm: number }[];
  byPlacement: { placementId: string; impressions: number; clicks: number; revenue: number; cpm: number; ctr: number }[];
  byCountry: { country: string; impressions: number; clicks: number; revenue: number }[];
  lastSyncedAt: string | null;
  lastSyncStatus: "ok" | "error" | "never";
  lastSyncError: string | null;
}

export interface GranularConsent {
  essential: true;
  analytics: boolean;
  advertising: boolean;
  personalizedAds: boolean;
  gdprConsent: boolean;
  ccpaConsent: boolean;
  saved: boolean;
  updatedAt?: string;
}
