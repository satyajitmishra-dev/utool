import { QuotaStatus } from "./quota-types";

export async function fetchQuotaFromServer(): Promise<QuotaStatus> {
  const res = await fetch("/api/quota", {
    method: "GET",
    headers: {
      "Cache-Control": "no-cache",
      "Pragma": "no-cache",
    },
  });

  if (!res.ok) {
    throw new Error("Failed to fetch quota from server");
  }

  return await res.json();
}

export interface ConsumeParams {
  toolSlug: string;
  success: boolean;
  executionTime: number;
  idempotencyKey: string;
  guestId?: string;
}

export async function sendConsumeRequest(params: ConsumeParams): Promise<{ success: boolean; remaining: number | "unlimited"; balance: any }> {
  const res = await fetch("/api/quota/consume", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Failed to consume quota: ${errorText || res.statusText}`);
  }

  return await res.json();
}
