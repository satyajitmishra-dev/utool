import { QuotaLimitSettings, ToolCost } from "./quota-types";

export const LOCAL_STORAGE_KEYS = {
  GUEST_USAGE: "utool_guest_usage",
  GUEST_ID: "utool_anonymous_id",
  QUOTA_CACHE: "utool_quota_cache",
};

export const DEFAULT_LIMITS: QuotaLimitSettings["limits"] = {
  guest: { daily_uses: 2, ai_credits: 10, storage_bytes: 52428800, api_calls: 0 },
  free: { daily_uses: 5, ai_credits: 50, storage_bytes: 104857600, api_calls: 50 },
  pro: { daily_uses: "unlimited", ai_credits: "unlimited", storage_bytes: 10737418240, api_calls: 1000 },
  enterprise: { daily_uses: "unlimited", ai_credits: "unlimited", storage_bytes: "unlimited", api_calls: "unlimited" },
  developer: { daily_uses: "unlimited", ai_credits: "unlimited", storage_bytes: "unlimited", api_calls: "unlimited" },
  vip: { daily_uses: "unlimited", ai_credits: "unlimited", storage_bytes: "unlimited", api_calls: "unlimited" },
  beta: { daily_uses: "unlimited", ai_credits: "unlimited", storage_bytes: 10737418240, api_calls: 1000 },
  lifetime: { daily_uses: "unlimited", ai_credits: "unlimited", storage_bytes: "unlimited", api_calls: "unlimited" }
};

export const DEFAULT_TOOL_COSTS: Record<string, ToolCost> = {
  "background-remover": { resource: "ai_credits", cost: 5 },
  "speech-to-text": { resource: "ai_credits", cost: 2 },
  "ocr": { resource: "ai_credits", cost: 2 },
  "subtitle-generator": { resource: "ai_credits", cost: 4 },
  "essay-writer": { resource: "ai_credits", cost: 2 },
  "paragraph-writer": { resource: "ai_credits", cost: 2 },
  "grammar-checker": { resource: "ai_credits", cost: 1 },
  "text-simplifier": { resource: "ai_credits", cost: 1 },
  "cover-letter": { resource: "ai_credits", cost: 2 },
  "code-generator": { resource: "ai_credits", cost: 3 },
  "code-explainer": { resource: "ai_credits", cost: 3 },
  "pdf-summarizer": { resource: "ai_credits", cost: 3 },
  "image-ocr": { resource: "ai_credits", cost: 2 },
  "meeting-notes": { resource: "ai_credits", cost: 3 },
  "text-to-speech": { resource: "ai_credits", cost: 1 },
  "prompt-generator": { resource: "ai_credits", cost: 2 }
};

export const STANDARD_DEFAULT_COST: ToolCost = {
  resource: "daily_uses",
  cost: 1,
};
