import { adminDb } from "@/lib/firebase-admin";
import { isAdmin } from "@/app/actions/support";
import { FieldValue } from "firebase-admin/firestore";
import { DEFAULT_LIMITS } from "@/lib/quota/quota-constants";
import { QuotaLimitSettings, QuotaTier } from "@/lib/quota/quota-types";
import { getUTCOfToday } from "@/lib/quota/quota-utils";

export interface AdminContext {
  isAuthorized: boolean;
  isPrimaryAdmin: boolean;
  role: string;
  canWrite: boolean;
  permissions: {
    owner: boolean;
    super_admin: boolean;
    admin: boolean;
    support: boolean;
    finance: boolean;
    developer: boolean;
    moderator: boolean;
    read_only: boolean;
  };
}

export async function getAdminContext(uid: string, email?: string): Promise<AdminContext> {
  const emptyPerms = {
    owner: false,
    super_admin: false,
    admin: false,
    support: false,
    finance: false,
    developer: false,
    moderator: false,
    read_only: false,
  };

  if (!uid) {
    return { isAuthorized: false, isPrimaryAdmin: false, role: "guest", canWrite: false, permissions: emptyPerms };
  }

  // Primary owner check via ADMIN_MAIL (consistent with isAdmin() across /admin pages)
  const adminMailEnv = process.env.ADMIN_MAIL?.toLowerCase().trim();
  const emailLower = email?.toLowerCase().trim();
  const emailMatchesEnv = Boolean(
    adminMailEnv && emailLower && (emailLower === adminMailEnv || emailLower === adminMailEnv.replace("@", ""))
  );
  const primary = emailMatchesEnv || (await isAdmin(uid));

  if (primary) {
    return {
      isAuthorized: true,
      isPrimaryAdmin: true,
      role: "owner",
      canWrite: true,
      permissions: {
        owner: true,
        super_admin: true,
        admin: true,
        support: true,
        finance: true,
        developer: true,
        moderator: true,
        read_only: true,
      },
    };
  }

  try {
    if (adminDb) {
      const userSnap = await adminDb.collection("users").doc(uid).get();
      if (userSnap.exists) {
        const role = String(userSnap.data()?.role || "user").toLowerCase();
        const isStaff = ["owner", "super_admin", "admin", "support", "finance", "developer", "moderator"].includes(role);
        if (isStaff) {
          return {
            isAuthorized: true,
            isPrimaryAdmin: false,
            role,
            canWrite: role !== "read_only",
            permissions: {
              owner: role === "owner",
              super_admin: role === "owner" || role === "super_admin",
              admin: role === "owner" || role === "super_admin" || role === "admin",
              support: ["owner", "super_admin", "admin", "support"].includes(role),
              finance: ["owner", "super_admin", "admin", "finance"].includes(role),
              developer: ["owner", "super_admin", "admin", "developer"].includes(role),
              moderator: ["owner", "super_admin", "admin", "moderator"].includes(role),
              read_only: true,
            },
          };
        }
      }
    }
  } catch (err) {
    console.warn("[getAdminContext] Role lookup failed:", err);
  }

  return { isAuthorized: false, isPrimaryAdmin: false, role: "user", canWrite: false, permissions: emptyPerms };
}

export function isQuotaExceededError(err: unknown): boolean {
  const e = err as { code?: number; message?: string } | null;
  const msg = String(e?.message || "").toLowerCase();
  return e?.code === 8 || msg.includes("quota exceeded") || msg.includes("resource_exhausted");
}

export function toISOStringSafe(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === "string") {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (typeof val === "number") {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val.toISOString();
  }
  if (typeof val === "object") {
    const obj = val as { toDate?: () => Date; seconds?: number; _seconds?: number };
    if (typeof obj.toDate === "function") {
      try {
        const d = obj.toDate();
        return Number.isNaN(d.getTime()) ? null : d.toISOString();
      } catch {
        return null;
      }
    }
    const secs = typeof obj.seconds === "number" ? obj.seconds : typeof obj._seconds === "number" ? obj._seconds : null;
    if (secs !== null) {
      const d = new Date(secs * 1000);
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    }
  }
  return null;
}

export function toDateSafe(val: unknown): Date | null {
  const iso = toISOStringSafe(val);
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export interface NormalizedUserQuota {
  tier: QuotaTier;
  dailyUsesUsed: number;
  dailyUsesLimit: number | "unlimited";
  aiCreditsUsed: number;
  aiCreditsLimit: number | "unlimited";
  storageUsedBytes: number;
  storageLimitBytes: number | "unlimited";
  apiCallsUsed: number;
  apiCallsLimit: number | "unlimited";
  totalUses: number;
  creditsBalance: number | null;
  lastUsageDate: string | null;
  resetAt: string | null;
  hasLiveBalances: boolean;
}

const VALID_TIERS = new Set<QuotaTier>([
  "guest",
  "free",
  "pro",
  "enterprise",
  "developer",
  "vip",
  "beta",
  "lifetime",
]);

export function resolveUserTier(userData: Record<string, any>): QuotaTier {
  const raw = String(userData.subscriptionTier || userData.tier || "free").toLowerCase();
  return VALID_TIERS.has(raw as QuotaTier) ? (raw as QuotaTier) : "free";
}

export function normalizeUserQuota(
  userData: Record<string, any>,
  settings?: QuotaLimitSettings | null,
  todayStr: string = getUTCOfToday()
): NormalizedUserQuota {
  const tier = resolveUserTier(userData);
  const tierDefaults = settings?.limits?.[tier] || DEFAULT_LIMITS[tier] || DEFAULT_LIMITS.free;
  const qb = (userData.quotaBalances || {}) as Record<string, any>;
  const hasLiveBalances = Object.keys(qb).length > 0;

  const manualResetMs = settings?.manualResetTime ? new Date(settings.manualResetTime).getTime() : 0;
  const updatedAtMs = toDateSafe(userData.updatedAt)?.getTime() || 0;
  const dbResetAt = toDateSafe(userData.resetAt);
  const lastUsageDate = typeof userData.lastUsageDate === "string"
    ? userData.lastUsageDate
    : typeof userData.dailyUsageDate === "string"
    ? userData.dailyUsageDate
    : null;

  const isStaleDay =
    (lastUsageDate !== null && lastUsageDate !== todayStr) ||
    (dbResetAt !== null && dbResetAt.getTime() < Date.now()) ||
    (manualResetMs > 0 && updatedAtMs < manualResetMs);

  const readLimit = (key: "daily_uses" | "ai_credits" | "storage_bytes" | "api_calls", legacyVal?: unknown): number | "unlimited" => {
    const liveLimit = qb[key]?.limit;
    if (liveLimit === "unlimited") return "unlimited";
    if (typeof liveLimit === "number" && Number.isFinite(liveLimit)) return liveLimit;
    if (typeof legacyVal === "number" && Number.isFinite(legacyVal)) return legacyVal;
    const def = tierDefaults[key];
    if (def === "unlimited") return "unlimited";
    return typeof def === "number" ? def : 0;
  };

  const dailyUsesLimit = readLimit("daily_uses", userData.dailyLimit);
  const aiCreditsLimit = readLimit("ai_credits", userData.maxDailyAICredits);
  const storageLimitBytes = readLimit("storage_bytes", userData.maxStorageBytes);
  const apiCallsLimit = readLimit("api_calls");

  const dailyRaw =
    typeof qb.daily_uses?.used === "number"
      ? qb.daily_uses.used
      : typeof userData.dailyUsage === "number"
      ? userData.dailyUsage
      : typeof userData.dailyUsageCount === "number"
      ? userData.dailyUsageCount
      : 0;

  const aiRaw = typeof qb.ai_credits?.used === "number" ? qb.ai_credits.used : 0;
  const apiRaw = typeof qb.api_calls?.used === "number" ? qb.api_calls.used : 0;
  const storageRaw =
    typeof qb.storage_bytes?.used === "number" && qb.storage_bytes.used > 0
      ? qb.storage_bytes.used
      : typeof userData.storageUsedBytes === "number"
      ? userData.storageUsedBytes
      : 0;

  const totalUses = Math.max(
    typeof userData.totalUsage === "number" ? userData.totalUsage : 0,
    typeof userData.totalLifetimeUsage === "number" ? userData.totalLifetimeUsage : 0
  );

  const creditsBalance = typeof userData.credits === "number" && Number.isFinite(userData.credits)
    ? userData.credits
    : null;

  return {
    tier,
    dailyUsesUsed: isStaleDay ? 0 : Math.max(0, dailyRaw),
    dailyUsesLimit,
    aiCreditsUsed: Math.max(0, aiRaw),
    aiCreditsLimit,
    storageUsedBytes: Math.max(0, storageRaw),
    storageLimitBytes,
    apiCallsUsed: isStaleDay ? 0 : Math.max(0, apiRaw),
    apiCallsLimit,
    totalUses,
    creditsBalance,
    lastUsageDate,
    resetAt: toISOStringSafe(qb.daily_uses?.resetAt || userData.resetAt),
    hasLiveBalances,
  };
}

export function serializeForAudit(val: unknown): unknown {
  if (val === undefined) return null;
  if (val === null || typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
    return val;
  }
  const iso = toISOStringSafe(val);
  if (iso && typeof val === "object" && ("toDate" in (val as object) || "seconds" in (val as object) || val instanceof Date)) {
    return iso;
  }
  if (Array.isArray(val)) {
    return val.map((item) => serializeForAudit(item));
  }
  if (typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = serializeForAudit(v);
    }
    return out;
  }
  return String(val);
}

export interface WriteAuditLogInput {
  adminUid: string;
  adminEmail: string;
  targetUid?: string;
  targetEmail?: string;
  action: string;
  sourceModule: string;
  changedFields?: { field: string; before: unknown; after: unknown }[];
  reason: string;
  status?: "success" | "failed";
  ipAddress?: string;
  userAgent?: string;
  executionDurationMs?: number;
  correlationId?: string;
  requestId?: string;
}

export async function writeAdminAuditLog(input: WriteAuditLogInput): Promise<string | null> {
  if (!adminDb) return null;
  try {
    const ref = adminDb.collection("admin_audit_logs").doc();
    await ref.set({
      id: ref.id,
      correlationId: input.correlationId || `corr_${ref.id.slice(0, 8)}`,
      requestId: input.requestId || `req_${ref.id.slice(0, 8)}`,
      adminUid: input.adminUid,
      adminEmail: input.adminEmail,
      targetUid: input.targetUid || null,
      targetEmail: input.targetEmail || null,
      action: input.action,
      sourceModule: input.sourceModule,
      changedFields: (input.changedFields || []).map((cf) => ({
        field: cf.field,
        before: serializeForAudit(cf.before),
        after: serializeForAudit(cf.after),
      })),
      executionDurationMs: input.executionDurationMs ?? 0,
      status: input.status || "success",
      reason: input.reason,
      ipAddress: input.ipAddress || "server",
      userAgent: input.userAgent || "unknown",
      timestamp: FieldValue.serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    console.warn("[writeAdminAuditLog] Failed to persist audit log:", err);
    return null;
  }
}

export interface NormalizedAuditLog {
  id: string;
  correlationId?: string;
  requestId?: string;
  adminUid: string;
  adminEmail: string;
  targetUid?: string;
  targetEmail?: string;
  action: string;
  sourceModule?: string;
  changedFields?: { field: string; before: unknown; after: unknown }[];
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp: string;
  status?: string;
}

export function normalizeAuditLogDoc(id: string, data: Record<string, any>, source: "admin" | "tool" = "admin"): NormalizedAuditLog {
  if (source === "tool") {
    const prev = (data.previousValues || {}) as Record<string, any>;
    const next = (data.newValues || {}) as Record<string, any>;
    const changedFields = Object.keys(next).map((k) => ({
      field: k,
      before: serializeForAudit(prev[k]),
      after: serializeForAudit(next[k]),
    }));

    return {
      id: `tool_${id}`,
      adminUid: data.adminUid || "system",
      adminEmail: data.adminEmail || "system",
      targetUid: data.toolId || undefined,
      targetEmail: data.toolName ? `${data.toolName} (${data.toolId})` : data.toolId || undefined,
      action: "UPDATE_TOOL_METADATA",
      sourceModule: "Tool Lifecycle",
      changedFields,
      reason: data.reason || "Tool metadata updated",
      status: "success",
      timestamp: toISOStringSafe(data.timestamp) || new Date(0).toISOString(),
    };
  }

  let changedFields = Array.isArray(data.changedFields) ? data.changedFields : undefined;
  if (!changedFields && data.details && typeof data.details === "object") {
    changedFields = Object.entries(data.details).map(([k, v]) => ({
      field: k,
      before: null,
      after: serializeForAudit(v),
    }));
  }

  return {
    id,
    correlationId: data.correlationId || undefined,
    requestId: data.requestId || undefined,
    adminUid: data.adminUid || data.operatorUid || "system",
    adminEmail: data.adminEmail || data.operatorEmail || "system",
    targetUid: data.targetUid || undefined,
    targetEmail: data.targetEmail || undefined,
    action: String(data.action || "UNKNOWN_ACTION").toUpperCase(),
    sourceModule: data.sourceModule || (data.operatorUid ? "Quota Settings" : "Admin Portal"),
    changedFields,
    reason: data.reason || (typeof data.details?.message === "string" ? data.details.message : undefined),
    ipAddress: data.ipAddress || undefined,
    userAgent: data.userAgent || undefined,
    status: data.status || "success",
    timestamp: toISOStringSafe(data.timestamp) || new Date(0).toISOString(),
  };
}
