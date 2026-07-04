import { LOCAL_STORAGE_KEYS } from "./quota-constants";
import { getUTCOfToday } from "./quota-utils";
import { QuotaStatus } from "./quota-types";
import { getAnonymousId } from "@/utils/anonymous-id";

interface LocalGuestUsage {
  dailyCount: number;
  lastReset: string; // ISO date string or date part
}

export function getLocalGuestUsage(): LocalGuestUsage {
  if (typeof window === "undefined") {
    return { dailyCount: 0, lastReset: getUTCOfToday() };
  }

  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEYS.GUEST_USAGE);
    if (stored) {
      const parsed = JSON.parse(stored) as LocalGuestUsage;
      const today = getUTCOfToday();
      
      // Reset if UTC day has changed
      if (parsed.lastReset !== today) {
        const fresh = { dailyCount: 0, lastReset: today };
        localStorage.setItem(LOCAL_STORAGE_KEYS.GUEST_USAGE, JSON.stringify(fresh));
        return fresh;
      }
      return parsed;
    }
  } catch (e) {
    console.warn("[Quota Storage] Failed to read guest usage from localStorage:", e);
  }

  const defaultUsage = { dailyCount: 0, lastReset: getUTCOfToday() };
  try {
    localStorage.setItem(LOCAL_STORAGE_KEYS.GUEST_USAGE, JSON.stringify(defaultUsage));
  } catch (_) {}
  return defaultUsage;
}

export function saveLocalGuestUsage(usage: LocalGuestUsage): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEYS.GUEST_USAGE, JSON.stringify(usage));
  } catch (e) {
    console.warn("[Quota Storage] Failed to write guest usage to localStorage:", e);
  }
}

export function getCachedQuotaStatus(): QuotaStatus | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEYS.QUOTA_CACHE);
    if (stored) {
      return JSON.parse(stored) as QuotaStatus;
    }
  } catch (_) {}
  return null;
}

export function cacheQuotaStatus(status: QuotaStatus): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEYS.QUOTA_CACHE, JSON.stringify(status));
  } catch (_) {}
}

export function clearQuotaCache(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEYS.QUOTA_CACHE);
  } catch (_) {}
}

export function getQuotaIdentifier(userId: string | null | undefined): string {
  if (userId) return userId;
  return getAnonymousId();
}
