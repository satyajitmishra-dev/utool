import { adminDb } from "@/lib/firebase-admin";
import { decryptSecret } from "./encryption";
import { getManagedAdNetworks, getManagedAdSettings } from "./monetization-server";
import { ProviderAnalyticsRecord, ProviderAnalyticsSummary } from "./monetization-types";
import { toISOStringSafe } from "@/lib/admin/helpers";

export const ADSTERRA_API_BASE = "https://api3.adsterratools.com/publisher";
const REQUEST_TIMEOUT_MS = 10000;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const apiCache = new Map<string, { expiresAt: number; data: unknown }>();

interface AdsterraDomain {
  id: number | string;
  title: string;
}

interface AdsterraPlacement {
  id: number | string;
  domain_id?: number | string;
  title: string;
}

async function fetchAdsterraJson(
  path: string,
  apiToken: string,
  baseUrl = ADSTERRA_API_BASE,
  retries = 1
): Promise<any> {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const url = `${cleanBase}${path.startsWith("/") ? path : `/${path}`}`;
  const cacheKey = `${url}`;

  const cached = apiCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          "X-API-Key": apiToken,
          Accept: "application/json",
        },
        signal: controller.signal,
        cache: "no-store",
      });

      clearTimeout(timer);

      if (res.status === 401 || res.status === 403) {
        throw new Error(`Adsterra API authentication failed (HTTP ${res.status}). Check your Publisher API token.`);
      }
      if (res.status === 429 || res.status >= 500) {
        lastError = new Error(`Adsterra API returned HTTP ${res.status}.`);
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
        throw lastError;
      }
      if (!res.ok) {
        throw new Error(`Adsterra API error (HTTP ${res.status}).`);
      }

      const json = await res.json();
      apiCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, data: json });
      return json;
    } catch (err: any) {
      clearTimeout(timer);
      if (err?.name === "AbortError") {
        lastError = new Error("Adsterra API request timed out after 10 seconds.");
      } else {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
      if (attempt < retries && !String(lastError.message).includes("authentication failed")) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError || new Error("Adsterra API request failed.");
}

function extractItemsArray(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.items)) return payload.items;
  return [];
}

export async function testAdsterraConnection(params: {
  apiToken: string;
  baseUrl?: string;
}): Promise<{
  ok: boolean;
  domainsCount: number;
  placementsCount: number;
  domains: AdsterraDomain[];
  placements: AdsterraPlacement[];
  message: string;
}> {
  const baseUrl = params.baseUrl || ADSTERRA_API_BASE;
  const domainsPayload = await fetchAdsterraJson("/domains.json", params.apiToken, baseUrl, 0);
  const placementsPayload = await fetchAdsterraJson("/placements.json", params.apiToken, baseUrl, 0);

  const domains = extractItemsArray(domainsPayload) as AdsterraDomain[];
  const placements = extractItemsArray(placementsPayload) as AdsterraPlacement[];

  return {
    ok: true,
    domainsCount: domains.length,
    placementsCount: placements.length,
    domains,
    placements,
    message: `Connected successfully. Found ${domains.length} domain(s) and ${placements.length} placement(s).`,
  };
}

export async function syncAdsterraAnalytics(params?: {
  startDate?: string;
  finishDate?: string;
  networkId?: string;
}): Promise<{
  syncedRecords: number;
  startDate: string;
  finishDate: string;
  message: string;
}> {
  if (!adminDb) {
    throw new Error("Firebase Admin is not configured.");
  }

  const networkId = params?.networkId || "adsterra";
  const networks = await getManagedAdNetworks();
  const network = networks.find((n) => n.id === networkId);

  if (!network) {
    throw new Error(`Ad network "${networkId}" not found.`);
  }
  if (!network.encryptedApiKey) {
    throw new Error("Adsterra Publisher API token is not configured yet.");
  }

  const apiToken = decryptSecret(network.encryptedApiKey);
  const baseUrl = network.settings?.apiBaseUrl || ADSTERRA_API_BASE;

  const end = params?.finishDate ? new Date(params.finishDate) : new Date();
  const start = params?.startDate
    ? new Date(params.startDate)
    : new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);

  const startDate = start.toISOString().split("T")[0];
  const finishDate = end.toISOString().split("T")[0];

  const query = new URLSearchParams({
    start_date: startDate,
    finish_date: finishDate,
    group_by: "date,placement",
  });
  if (network.settings?.domainId) {
    query.set("domain", String(network.settings.domainId));
  }

  const statsPayload = await fetchAdsterraJson(`/stats.json?${query.toString()}`, apiToken, baseUrl, 1);
  const items = extractItemsArray(statsPayload);

  // Also try country breakdown (optional — ignore if provider rejects multiple group_by values)
  let countryItems: any[] = [];
  try {
    const cq = new URLSearchParams({
      start_date: startDate,
      finish_date: finishDate,
      group_by: "country",
    });
    if (network.settings?.domainId) cq.set("domain", String(network.settings.domainId));
    const cPayload = await fetchAdsterraJson(`/stats.json?${cq.toString()}`, apiToken, baseUrl, 0);
    countryItems = extractItemsArray(cPayload);
  } catch {
    countryItems = [];
  }

  const nowIso = new Date().toISOString();
  const batch = adminDb.batch();
  let writeCount = 0;

  for (const row of items) {
    const date = String(row.date || startDate);
    const placementId = String(row.placement ?? row.placement_id ?? "all");
    const docId = `${networkId}_${date}_${placementId}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    const ref = adminDb.collection("ad_analytics").doc(docId);

    const impressions = Number(row.impression ?? row.impressions ?? 0) || 0;
    const clicks = Number(row.clicks ?? row.click ?? 0) || 0;
    const revenue = Number(row.revenue ?? 0) || 0;
    const cpm = Number(row.cpm ?? (impressions > 0 ? (revenue / impressions) * 1000 : 0)) || 0;
    const ctr = Number(row.ctr ?? (impressions > 0 ? (clicks / impressions) * 100 : 0)) || 0;

    const record: ProviderAnalyticsRecord = {
      id: docId,
      networkId,
      date,
      placementId,
      country: String(row.country || "ALL"),
      impressions,
      clicks,
      ctr,
      cpm,
      revenue,
      currency: "USD",
      source: "adsterra_api",
      syncedAt: nowIso,
    };
    batch.set(ref, record, { merge: true });
    writeCount++;
  }

  for (const row of countryItems) {
    const country = String(row.country || "").toUpperCase();
    if (!country) continue;
    const docId = `${networkId}_country_${startDate}_${finishDate}_${country}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    const ref = adminDb.collection("ad_analytics").doc(docId);
    batch.set(
      ref,
      {
        id: docId,
        networkId,
        date: finishDate,
        placementId: "country_agg",
        country,
        impressions: Number(row.impression ?? row.impressions ?? 0) || 0,
        clicks: Number(row.clicks ?? row.click ?? 0) || 0,
        ctr: Number(row.ctr ?? 0) || 0,
        cpm: Number(row.cpm ?? 0) || 0,
        revenue: Number(row.revenue ?? 0) || 0,
        currency: "USD",
        source: "adsterra_api",
        syncedAt: nowIso,
      },
      { merge: true }
    );
    writeCount++;
  }

  if (writeCount > 0) {
    await batch.commit();
  }

  await adminDb.collection("ad_settings").doc("global").set(
    {
      lastSyncedAt: nowIso,
      lastSyncStatus: "ok",
      lastSyncError: null,
    },
    { merge: true }
  );

  return {
    syncedRecords: items.length,
    startDate,
    finishDate,
    message: `Synced ${items.length} provider report row(s) (${startDate} to ${finishDate}).`,
  };
}

export async function getProviderAnalyticsSummary(params?: {
  startDate?: string;
  finishDate?: string;
  networkId?: string;
  existingSettings?: { lastSyncedAt: string | null; lastSyncStatus: "ok" | "error" | "never"; lastSyncError: string | null };
}): Promise<ProviderAnalyticsSummary> {
  const settings = params?.existingSettings || (await getManagedAdSettings());
  const empty: ProviderAnalyticsSummary = {
    hasProviderData: false,
    impressions: 0,
    clicks: 0,
    ctr: 0,
    cpm: 0,
    revenue: 0,
    currency: "USD",
    byDate: [],
    byPlacement: [],
    byCountry: [],
    lastSyncedAt: settings.lastSyncedAt,
    lastSyncStatus: settings.lastSyncStatus,
    lastSyncError: settings.lastSyncError,
  };

  if (!adminDb) return empty;

  const snap = await adminDb.collection("ad_analytics").limit(500).get().catch(() => null);
  if (!snap || snap.empty) return empty;

  const dateMap = new Map<string, { impressions: number; clicks: number; revenue: number }>();
  const placementMap = new Map<string, { impressions: number; clicks: number; revenue: number }>();
  const countryMap = new Map<string, { impressions: number; clicks: number; revenue: number }>();

  let impressions = 0;
  let clicks = 0;
  let revenue = 0;
  let rowCount = 0;

  snap.docs.forEach((doc) => {
    const d = doc.data() as ProviderAnalyticsRecord;
    if (params?.networkId && d.networkId !== params.networkId) return;
    if (params?.startDate && d.date < params.startDate) return;
    if (params?.finishDate && d.date > params.finishDate) return;

    if (d.placementId === "country_agg") {
      const curr = countryMap.get(d.country) || { impressions: 0, clicks: 0, revenue: 0 };
      curr.impressions += Number(d.impressions) || 0;
      curr.clicks += Number(d.clicks) || 0;
      curr.revenue += Number(d.revenue) || 0;
      countryMap.set(d.country, curr);
      return;
    }

    rowCount++;
    const imp = Number(d.impressions) || 0;
    const clk = Number(d.clicks) || 0;
    const rev = Number(d.revenue) || 0;
    impressions += imp;
    clicks += clk;
    revenue += rev;

    const dm = dateMap.get(d.date) || { impressions: 0, clicks: 0, revenue: 0 };
    dm.impressions += imp;
    dm.clicks += clk;
    dm.revenue += rev;
    dateMap.set(d.date, dm);

    const pm = placementMap.get(d.placementId) || { impressions: 0, clicks: 0, revenue: 0 };
    pm.impressions += imp;
    pm.clicks += clk;
    pm.revenue += rev;
    placementMap.set(d.placementId, pm);
  });

  if (rowCount === 0 && countryMap.size === 0) return empty;

  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const cpm = impressions > 0 ? (revenue / impressions) * 1000 : 0;

  return {
    hasProviderData: true,
    impressions,
    clicks,
    ctr: parseFloat(ctr.toFixed(2)),
    cpm: parseFloat(cpm.toFixed(3)),
    revenue: parseFloat(revenue.toFixed(4)),
    currency: "USD",
    byDate: Array.from(dateMap.entries())
      .map(([date, v]) => ({
        date,
        impressions: v.impressions,
        clicks: v.clicks,
        revenue: parseFloat(v.revenue.toFixed(4)),
        cpm: v.impressions > 0 ? parseFloat(((v.revenue / v.impressions) * 1000).toFixed(3)) : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    byPlacement: Array.from(placementMap.entries())
      .map(([placementId, v]) => ({
        placementId,
        impressions: v.impressions,
        clicks: v.clicks,
        revenue: parseFloat(v.revenue.toFixed(4)),
        cpm: v.impressions > 0 ? parseFloat(((v.revenue / v.impressions) * 1000).toFixed(3)) : 0,
        ctr: v.impressions > 0 ? parseFloat(((v.clicks / v.impressions) * 100).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue || b.impressions - a.impressions),
    byCountry: Array.from(countryMap.entries())
      .map(([country, v]) => ({
        country,
        impressions: v.impressions,
        clicks: v.clicks,
        revenue: parseFloat(v.revenue.toFixed(4)),
      }))
      .sort((a, b) => b.revenue - a.revenue || b.impressions - a.impressions),
    lastSyncedAt: toISOStringSafe(settings.lastSyncedAt),
    lastSyncStatus: settings.lastSyncStatus,
    lastSyncError: settings.lastSyncError,
  };
}
