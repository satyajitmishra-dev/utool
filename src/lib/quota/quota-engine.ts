import { auth } from "@/config/firebase";
import {
  getLocalGuestUsage,
  saveLocalGuestUsage,
  getCachedQuotaStatus,
  cacheQuotaStatus,
} from "./quota-storage";
import { sendConsumeRequest } from "./quota-service";
import {
  QuotaExceededError,
  MaintenanceModeError,
  QuotaDisabledError,
  OfflineBlockedError,
} from "./quota-errors";
import {
  DEFAULT_LIMITS,
  DEFAULT_TOOL_COSTS,
  STANDARD_DEFAULT_COST,
} from "./quota-constants";
import { generateUUID } from "./quota-utils";
import { QuotaStatus, ToolCost, QuotaResourceType } from "./quota-types";

// Client-side local listeners to trigger UI updates
type QuotaListener = (status: QuotaStatus) => void;
const listeners = new Set<QuotaListener>();

export const quota = {
  // Subscribe to real-time quota status updates (e.g. for badges)
  subscribe(listener: QuotaListener) {
    listeners.add(listener);
    // Push current cached status immediately
    const cached = this.getStatus();
    if (cached) listener(cached);
    return () => {
      listeners.delete(listener);
    };
  },

  notifyListeners(status: QuotaStatus) {
    listeners.forEach((l) => l(status));
  },

  // Check if current user is logged in
  isLoggedIn(): boolean {
    return !!auth.currentUser;
  },

  // Get current quota status from cache or fallback
  getStatus(): QuotaStatus {
    const cached = getCachedQuotaStatus();
    if (cached) return cached;

    // Build fallback status based on current login state
    const loggedIn = this.isLoggedIn();
    const tier = loggedIn ? "free" : "guest";

    const balances: any = {};
    const limits = DEFAULT_LIMITS[tier];

    for (const key of Object.keys(DEFAULT_LIMITS.free)) {
      const limit = limits[key as QuotaResourceType] ?? 0;
      balances[key] = {
        used: 0,
        limit,
        unlimited: limit === "unlimited",
        resetAt: null,
      };
    }

    return {
      balances,
      tier,
      maintenanceMode: false,
      quotaDisabled: false,
    };
  },

  // Returns the cost and resource type for a given tool slug
  getCost(toolSlug: string, status?: QuotaStatus): ToolCost {
    const currentStatus = status || this.getStatus();
    // In the future, this can read from a dynamic cost matrix returned from the server
    const costMatrix = (currentStatus as any).toolCosts || DEFAULT_TOOL_COSTS;
    return costMatrix[toolSlug] || STANDARD_DEFAULT_COST;
  },

  // 1. PRE-FLIGHT CHECK: Called before starting any tool processing
  async check(toolSlug: string): Promise<boolean> {
    const isOnline = typeof window !== "undefined" ? window.navigator.onLine : true;
    const loggedIn = this.isLoggedIn();

    // Guests check (both online and offline)
    if (!loggedIn) {
      const localGuest = getLocalGuestUsage();
      const guestLimit = 2; // Guest daily limit
      if (localGuest.dailyCount >= guestLimit) {
        throw new QuotaExceededError(`Guest daily limit of ${guestLimit} uses reached. Please log in or sign up to continue.`);
      }
      return true;
    }

    // Offline check for logged-in users
    if (!isOnline) {
      // Logged-in users are blocked offline to avoid desync
      throw new OfflineBlockedError();
    }

    // Load current cached status
    const status = this.getStatus();
    if (status.quotaDisabled) return true;
    if (status.maintenanceMode) throw new MaintenanceModeError();

    // Determine cost
    const toolCost = this.getCost(toolSlug, status);
    const balance = status.balances[toolCost.resource];

    if (!balance) {
      // If resource balance doesn't exist, allow it as fallback
      return true;
    }

    if (balance.unlimited || balance.limit === "unlimited") {
      return true;
    }

    const remaining = Number(balance.limit) - balance.used;
    if (remaining < toolCost.cost) {
      const resourceLabel = toolCost.resource === "ai_credits" ? "AI credits" : "daily uses";
      throw new QuotaExceededError(
        `Insufficient ${resourceLabel}. This tool requires ${toolCost.cost} credits, but you only have ${remaining} remaining. Upgrade to Pro for unlimited access.`
      );
    }

    return true;
  },

  // 2. POST-FLIGHT CONSUMPTION: Called only after successful tool execution
  async consume(
    toolSlug: string,
    options: { success: boolean; executionTime: number; idempotencyKey?: string }
  ): Promise<any> {
    const isOnline = typeof window !== "undefined" ? window.navigator.onLine : true;
    const loggedIn = this.isLoggedIn();
    const idempotencyKey = options.idempotencyKey || generateUUID();

    // Guests: consume locally first
    if (!loggedIn) {
      const localGuest = getLocalGuestUsage();
      if (options.success) {
        localGuest.dailyCount += 1;
        saveLocalGuestUsage(localGuest);
      }

      // If online, also send consume request asynchronously to log the event
      if (isOnline) {
        sendConsumeRequest({
          toolSlug,
          success: options.success,
          executionTime: options.executionTime,
          idempotencyKey,
          guestId: localStorage.getItem("utool_anonymous_id") || undefined,
        }).then((res) => {
          if (res && res.balance) {
            // Optimistically merge guest balance state
            const status = this.getStatus();
            const toolCost = this.getCost(toolSlug, status);
            if (status.balances[toolCost.resource]) {
              status.balances[toolCost.resource].used = localGuest.dailyCount;
              cacheQuotaStatus(status);
              this.notifyListeners(status);
            }
          }
        }).catch(console.error);
      } else {
        // Just trigger client listener update
        const status = this.getStatus();
        const toolCost = this.getCost(toolSlug, status);
        if (status.balances[toolCost.resource]) {
          status.balances[toolCost.resource].used = localGuest.dailyCount;
          cacheQuotaStatus(status);
          this.notifyListeners(status);
        }
      }
      return { success: true, remaining: Math.max(0, 2 - localGuest.dailyCount) };
    }

    // Logged-in user: Must be online to consume
    if (!isOnline) {
      throw new OfflineBlockedError();
    }

    // Server-side consume call
    const res = await sendConsumeRequest({
      toolSlug,
      success: options.success,
      executionTime: options.executionTime,
      idempotencyKey,
    });

    // Update local cached status from server response
    if (res && res.balance) {
      const status = this.getStatus();
      status.balances = res.balance;
      cacheQuotaStatus(status);
      this.notifyListeners(status);
    }

    return res;
  },

  // Instant non-promise methods for UI rendering
  canUse(toolSlug: string): boolean {
    const status = this.getStatus();
    if (status.quotaDisabled) return true;
    if (status.maintenanceMode) return false;

    const toolCost = this.getCost(toolSlug, status);
    const balance = status.balances[toolCost.resource];

    if (!balance) return true;
    if (balance.unlimited || balance.limit === "unlimited") return true;

    return (Number(balance.limit) - balance.used) >= toolCost.cost;
  },

  isUnlimited(toolSlug: string): boolean {
    const status = this.getStatus();
    const toolCost = this.getCost(toolSlug, status);
    const balance = status.balances[toolCost.resource];
    return balance ? (balance.unlimited || balance.limit === "unlimited") : false;
  },

  getRemaining(toolSlug: string): number | "unlimited" {
    const loggedIn = this.isLoggedIn();
    if (!loggedIn) {
      const localGuest = getLocalGuestUsage();
      return Math.max(0, 2 - localGuest.dailyCount);
    }

    const status = this.getStatus();
    const toolCost = this.getCost(toolSlug, status);
    const balance = status.balances[toolCost.resource];

    if (!balance) return 1;
    if (balance.unlimited || balance.limit === "unlimited") return "unlimited";

    return Math.max(0, Number(balance.limit) - balance.used);
  },
};
