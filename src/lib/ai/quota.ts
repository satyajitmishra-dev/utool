import { quota } from "@/lib/quota/quota-engine";
import { AI_TOOLS_REGISTRY } from "./registry";

export interface QuotaEstimate {
  baseCost: number;
  dynamicCost: number;
  totalCost: number;
  resource: string;
  isAvailable: boolean;
  remaining: number | "unlimited";
}

/**
 * Calculates credit cost dynamically based on active tool configuration and inputs.
 */
export function estimateCreditCost(
  toolId: string,
  inputs: Record<string, any>,
  fileMeta?: { size?: number; type?: string; pages?: number; duration?: number }
): number {
  const config = AI_TOOLS_REGISTRY[toolId];
  if (!config) return 1;

  let cost = config.creditCost;

  // Dynamic calculations
  if (config.dynamicPricing && fileMeta) {
    if (toolId === "pdf-summarizer" && typeof fileMeta.pages === "number") {
      // 1 credit per 5 pages, with a minimum of base cost (3)
      cost = Math.max(config.creditCost, Math.ceil(fileMeta.pages / 5) + 2);
    } else if ((toolId === "speech-to-text" || toolId === "meeting-notes") && typeof fileMeta.duration === "number") {
      // 1 credit per 60 seconds (1 minute), with a minimum of base cost
      const minutes = Math.max(1, Math.ceil(fileMeta.duration / 60));
      cost = Math.max(config.creditCost, minutes);
    }
  }

  // Adjust cost for exceptionally large requests (longer input texts add 1 credit)
  if (inputs.text && typeof inputs.text === "string" && inputs.text.length > 5000) {
    cost += 1;
  }
  if (inputs.code && typeof inputs.code === "string" && inputs.code.length > 5000) {
    cost += 1;
  }
  if (inputs.topic && typeof inputs.topic === "string" && inputs.topic.length > 2000) {
    cost += 1;
  }

  return cost;
}

/**
 * Client-side pre-flight check to see if the user can execute the generation.
 */
export async function checkAICredits(
  toolId: string,
  inputs: Record<string, any>,
  fileMeta?: { size?: number; type?: string; pages?: number; duration?: number }
): Promise<QuotaEstimate> {
  const totalCost = estimateCreditCost(toolId, inputs, fileMeta);
  const currentStatus = quota.getStatus();
  const costConfig = quota.getCost(toolId, currentStatus);
  const resource = costConfig.resource; // Usually "ai_credits"

  // Pre-flight check via core quota engine
  let isAvailable = false;
  try {
    isAvailable = await quota.check(toolId);
  } catch (err) {
    isAvailable = false;
  }

  const remaining = quota.getRemaining(toolId);

  return {
    baseCost: AI_TOOLS_REGISTRY[toolId]?.creditCost || 1,
    dynamicCost: totalCost - (AI_TOOLS_REGISTRY[toolId]?.creditCost || 1),
    totalCost,
    resource,
    isAvailable,
    remaining
  };
}

/**
 * Deducts credits after a successful generation. Passes calculated cost as customCost.
 */
export async function consumeAICredits(
  toolId: string,
  cost: number,
  executionTimeMs: number,
  idempotencyKey: string
): Promise<any> {
  return quota.consume(toolId, {
    success: true,
    executionTime: executionTimeMs,
    idempotencyKey,
    // Pass custom dynamic cost to Server route proxy
    ...({ customCost: cost } as any)
  });
}
