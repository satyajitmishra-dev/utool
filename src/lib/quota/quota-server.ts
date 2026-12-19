import { adminDb } from "@/lib/firebase-admin";
import { redis } from "@/lib/redis";
import { DEFAULT_LIMITS, DEFAULT_TOOL_COSTS } from "./quota-constants";
import { QuotaLimitSettings } from "./quota-types";

export async function getQuotaLimitsSettings(): Promise<QuotaLimitSettings> {
  try {
    const cached = await redis.get<QuotaLimitSettings>("system:quota_limits");
    if (cached) return cached;
  } catch (err) {
    console.warn("[Quota Server] Redis get settings failed, falling back to database:", err);
  }

  const docRef = adminDb.collection("system_settings").doc("quota_limits");
  const docSnap = await docRef.get();

  let settings: QuotaLimitSettings = {
    limits: DEFAULT_LIMITS,
    toolCosts: DEFAULT_TOOL_COSTS,
    quotaDisabled: false,
    maintenanceMode: false,
    manualResetTime: null,
  };

  if (docSnap.exists) {
    const data = docSnap.data() as Partial<QuotaLimitSettings>;
    if (data.limits) settings.limits = { ...settings.limits, ...data.limits };
    if (data.toolCosts) settings.toolCosts = { ...settings.toolCosts, ...data.toolCosts };
    if (data.quotaDisabled !== undefined) settings.quotaDisabled = data.quotaDisabled;
    if (data.maintenanceMode !== undefined) settings.maintenanceMode = data.maintenanceMode;
    if (data.manualResetTime !== undefined) settings.manualResetTime = data.manualResetTime;
  } else {
    // Seed settings in database
    await docRef.set(settings);
  }

  try {
    await redis.set("system:quota_limits", settings, { ex: 60 * 60 * 24 }); // 24 hours
  } catch (err) {
    console.warn("[Quota Server] Redis cache write settings failed:", err);
  }

  return settings;
}
