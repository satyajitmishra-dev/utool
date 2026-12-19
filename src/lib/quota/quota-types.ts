export type QuotaTier =
  | "guest"
  | "free"
  | "pro"
  | "enterprise"
  | "developer"
  | "vip"
  | "beta"
  | "lifetime";

export type QuotaResourceType =
  | "daily_uses"
  | "ai_credits"
  | "storage_bytes"
  | "api_calls"
  | "monthly_credits"
  | "team_seats"
  | "concurrent_jobs";

export interface QuotaBalance {
  used: number;
  limit: number | "unlimited";
  unlimited: boolean;
  resetAt: string | null; // ISO Date string or null
}

export interface QuotaStatus {
  balances: Record<QuotaResourceType, QuotaBalance>;
  tier: QuotaTier;
  maintenanceMode: boolean;
  quotaDisabled: boolean;
  toolCosts?: Record<string, ToolCost>;
}

export interface ToolCost {
  resource: QuotaResourceType;
  cost: number;
}

export interface UsageLog {
  id?: string;
  userId: string;
  email: string | null;
  tier: QuotaTier;
  toolSlug: string;
  timestamp: string; // ISO string
  status: "success" | "failed";
  errorMessage: string | null;
  executionTime: number; // in ms
  ip: string | null;
  userAgent: string | null;
  remainingQuota: number | "unlimited";
}

export interface QuotaLimitSettings {
  limits: Record<QuotaTier, Partial<Record<QuotaResourceType, number | "unlimited">>>;
  toolCosts: Record<string, ToolCost>;
  quotaDisabled: boolean;
  maintenanceMode: boolean;
  manualResetTime?: string | null;
}
