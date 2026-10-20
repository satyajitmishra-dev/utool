// src/services/admin-metrics.service.ts

import { adminDb } from "@/lib/firebase-admin";
import { DailyMetricsSummary, ToolExecutionRecord, ApplicationErrorRecord } from "@/lib/observability/types";
import { TOOL_REGISTRY } from "@/config/tool-registry";

export interface TimeRangeFilter {
  range: "24h" | "7d" | "30d" | "all";
}

export interface AdminOverviewStats {
  timeRange: string;
  generatedAt: string;
  timezone: string;
  users: {
    totalRegistered: number;
    newRegistrationsInRange: number;
    activeUsersInRange: number;
    proSubscribers: number;
    enterpriseSubscribers: number;
  };
  executions: {
    total: number;
    successful: number;
    failed: number;
    successRatePercent: number | null; // null if 0 attempts
    failureRatePercent: number | null;
    averageDurationMs: number | null;
    p95DurationMs: number | null;
  };
  api: {
    totalRequests: number;
    errorCount: number;
    errorRatePercent: number | null;
  };
  reviews: {
    total: number;
    averageRating: number | null;
    fiveStarCount: number;
  };
  topTools: {
    toolId: string;
    name: string;
    executions: number;
    failures: number;
    failureRatePercent: number;
  }[];
  highestFailureTools: {
    toolId: string;
    name: string;
    executions: number;
    failures: number;
    failureRatePercent: number;
  }[];
  coverage: {
    instrumentedToolsCount: number;
    totalRegisteredTools: number;
    coveragePercent: number;
  };
  systemNotice?: {
    type: "warning" | "error";
    message: string;
  };
}

/**
 * Calculates p95 value from a sorted array of numbers
 */
function calculateP95(sortedValues: number[]): number | null {
  if (sortedValues.length === 0) return null;
  const index = Math.ceil(0.95 * sortedValues.length) - 1;
  return sortedValues[Math.max(0, index)];
}

export async function getAdminOverviewMetrics(range: "24h" | "7d" | "30d" | "all" = "7d"): Promise<AdminOverviewStats> {
  const now = new Date();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  if (!adminDb) {
    return {
      timeRange: range,
      generatedAt: now.toISOString(),
      timezone,
      systemNotice: {
        type: "error",
        message: "Firebase Admin is not configured or initialized in this environment.",
      },
      users: { totalRegistered: 0, newRegistrationsInRange: 0, activeUsersInRange: 0, proSubscribers: 0, enterpriseSubscribers: 0 },
      executions: { total: 0, successful: 0, failed: 0, successRatePercent: null, failureRatePercent: null, averageDurationMs: null, p95DurationMs: null },
      api: { totalRequests: 0, errorCount: 0, errorRatePercent: null },
      reviews: { total: 0, averageRating: null, fiveStarCount: 0 },
      topTools: [],
      highestFailureTools: [],
      coverage: { instrumentedToolsCount: 0, totalRegisteredTools: TOOL_REGISTRY.length, coveragePercent: 0 },
    };
  }

  try {
    let daysBack = 7;
    if (range === "24h") daysBack = 1;
    else if (range === "30d") daysBack = 30;
    else if (range === "all") daysBack = 90;

    const startDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);
    const startDateStr = startDate.toISOString().split("T")[0];

    // 1. Fetch daily metrics rollups for the date range
    const dailyMetricsSnap = await adminDb
      .collection("daily_metrics")
      .where("date", ">=", startDateStr)
      .get();

  let totalExecutions = 0;
  let successfulExecutions = 0;
  let failedExecutions = 0;
  let totalDurationMs = 0;
  let apiRequestsTotal = 0;
  let apiErrorsTotal = 0;

  const toolExecMap: Record<string, number> = {};
  const toolFailMap: Record<string, number> = {};

  dailyMetricsSnap.docs.forEach((doc) => {
    const d = doc.data() as Partial<DailyMetricsSummary>;
    totalExecutions += d.totalExecutions || 0;
    successfulExecutions += d.successfulExecutions || 0;
    failedExecutions += d.failedExecutions || 0;
    totalDurationMs += d.totalDurationMs || 0;
    apiRequestsTotal += d.apiRequestsTotal || 0;
    apiErrorsTotal += d.errorsTotal || 0;

    if (d.toolExecutionCounts) {
      for (const [toolId, count] of Object.entries(d.toolExecutionCounts)) {
        toolExecMap[toolId] = (toolExecMap[toolId] || 0) + Number(count);
      }
    }
    if (d.toolFailureCounts) {
      for (const [toolId, count] of Object.entries(d.toolFailureCounts)) {
        toolFailMap[toolId] = (toolFailMap[toolId] || 0) + Number(count);
      }
    }
  });

  // 2. Fetch recent executions to compute accurate p95 duration
  let p95DurationMs: number | null = null;
  try {
    const recentExecSnap = await adminDb
      .collection("tool_executions")
      .where("status", "==", "succeeded")
      .orderBy("startTime", "desc")
      .limit(200)
      .get();

    const durations = recentExecSnap.docs
      .map((doc) => (doc.data() as ToolExecutionRecord).durationMs)
      .filter((d): d is number => typeof d === "number" && d > 0)
      .sort((a, b) => a - b);

    p95DurationMs = calculateP95(durations);
  } catch {
    // If index is building, keep p95 as null
  }

  // 3. User Accounts (Bounded count)
  let totalUsers = 0;
  let newUsersInRange = 0;
  let proCount = 0;
  let entCount = 0;
  let activeUsersInRange = 0;

  try {
    const usersSnap = await adminDb.collection("users").limit(1000).get();
    totalUsers = usersSnap.size;

    usersSnap.docs.forEach((doc) => {
      const u = doc.data();
      const tier = u.subscriptionTier?.toLowerCase();
      if (tier === "pro") proCount++;
      else if (tier === "enterprise") entCount++;

      const createdAt = u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt || 0);
      const lastActiveAt = u.lastActiveAt?.toDate ? u.lastActiveAt.toDate() : new Date(u.lastActiveAt || 0);

      if (createdAt >= startDate) newUsersInRange++;
      if (lastActiveAt >= startDate) activeUsersInRange++;
    });
  } catch (err) {
    console.warn("Failed to load user aggregation:", err);
  }

  // 4. Reviews count and average rating
  let reviewsTotal = 0;
  let reviewsAvg: number | null = null;
  let fiveStarReviews = 0;
  try {
    const revSnap = await adminDb.collection("reviews").limit(500).get();
    reviewsTotal = revSnap.size;
    if (reviewsTotal > 0) {
      let ratingSum = 0;
      revSnap.docs.forEach((doc) => {
        const r = doc.data();
        const rating = Number(r.rating) || 5;
        ratingSum += rating;
        if (rating === 5) fiveStarReviews++;
      });
      reviewsAvg = parseFloat((ratingSum / reviewsTotal).toFixed(1));
    }
  } catch (err) {
    console.warn("Failed to load reviews aggregation:", err);
  }

  // 5. Tool rankings
  const toolStats = Object.entries(toolExecMap).map(([toolId, count]) => {
    const failures = toolFailMap[toolId] || 0;
    const name = TOOL_REGISTRY.find((t) => t.slug === toolId)?.name || toolId;
    const failureRate = count > 0 ? parseFloat(((failures / count) * 100).toFixed(1)) : 0;
    return {
      toolId,
      name,
      executions: count,
      failures,
      failureRatePercent: failureRate,
    };
  });

  const topTools = [...toolStats].sort((a, b) => b.executions - a.executions).slice(0, 5);
  const highestFailureTools = [...toolStats]
    .filter((t) => t.failures > 0)
    .sort((a, b) => b.failureRatePercent - a.failureRatePercent)
    .slice(0, 5);

  const successRate =
    totalExecutions > 0 ? parseFloat(((successfulExecutions / totalExecutions) * 100).toFixed(1)) : null;
  const failureRate =
    totalExecutions > 0 ? parseFloat(((failedExecutions / totalExecutions) * 100).toFixed(1)) : null;
  const avgDuration =
    successfulExecutions > 0 ? Math.round(totalDurationMs / successfulExecutions) : null;
  const errorRate =
    apiRequestsTotal > 0 ? parseFloat(((apiErrorsTotal / apiRequestsTotal) * 100).toFixed(1)) : null;

  const totalRegistryTools = TOOL_REGISTRY.length;
  const instrumentedCount = Object.keys(toolExecMap).length;
  const coveragePercent =
    totalRegistryTools > 0 ? parseFloat(((instrumentedCount / totalRegistryTools) * 100).toFixed(1)) : 0;

  return {
    timeRange: range,
    generatedAt: now.toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    users: {
      totalRegistered: totalUsers,
      newRegistrationsInRange: newUsersInRange,
      activeUsersInRange,
      proSubscribers: proCount,
      enterpriseSubscribers: entCount,
    },
    executions: {
      total: totalExecutions,
      successful: successfulExecutions,
      failed: failedExecutions,
      successRatePercent: successRate,
      failureRatePercent: failureRate,
      averageDurationMs: avgDuration,
      p95DurationMs,
    },
    api: {
      totalRequests: apiRequestsTotal,
      errorCount: apiErrorsTotal,
      errorRatePercent: errorRate,
    },
    reviews: {
      total: reviewsTotal,
      averageRating: reviewsAvg,
      fiveStarCount: fiveStarReviews,
    },
    topTools,
    highestFailureTools,
    coverage: {
      instrumentedToolsCount: instrumentedCount,
      totalRegisteredTools: totalRegistryTools,
      coveragePercent,
    },
  };
} catch (error: any) {
  const isQuotaExceeded =
    error?.code === 8 ||
    String(error?.message).toLowerCase().includes("quota exceeded") ||
    String(error?.message).includes("RESOURCE_EXHAUSTED");

  console.warn("Firestore error while computing admin metrics:", error?.message || error);

  return {
    timeRange: range,
    generatedAt: now.toISOString(),
    timezone,
    systemNotice: {
      type: "warning",
      message: isQuotaExceeded
        ? "Google Cloud Firestore quota exceeded (RESOURCE_EXHAUSTED). Free tier daily limits for database operations have been reached. Metric rollups and real-time counters are temporarily degraded until the daily quota resets at 00:00 UTC or the project is upgraded to the Blaze pay-as-you-go plan."
        : `Database telemetry temporarily unavailable: ${error?.message || "Unknown database error"}`,
    },
    users: {
      totalRegistered: 0,
      newRegistrationsInRange: 0,
      activeUsersInRange: 0,
      proSubscribers: 0,
      enterpriseSubscribers: 0,
    },
    executions: {
      total: 0,
      successful: 0,
      failed: 0,
      successRatePercent: null,
      failureRatePercent: null,
      averageDurationMs: null,
      p95DurationMs: null,
    },
    api: {
      totalRequests: 0,
      errorCount: 0,
      errorRatePercent: null,
    },
    reviews: {
      total: 0,
      averageRating: null,
      fiveStarCount: 0,
    },
    topTools: [],
    highestFailureTools: [],
    coverage: {
      instrumentedToolsCount: 0,
      totalRegisteredTools: TOOL_REGISTRY.length,
      coveragePercent: 0,
    },
  };
}
}

/**
 * Fetches recent application errors grouped by stable error code
 */
export async function getAdminErrorMetrics(): Promise<{
  groupedErrors: { code: string; count: number; recentMessage: string; lastSeen: string }[];
  recentErrors: ApplicationErrorRecord[];
  systemNotice?: { type: "warning" | "error"; message: string };
}> {
  if (!adminDb) return { groupedErrors: [], recentErrors: [] };

  try {
    const errorsSnap = await adminDb
      .collection("application_errors")
      .orderBy("timestamp", "desc")
      .limit(100)
      .get();

    const recentErrors: ApplicationErrorRecord[] = errorsSnap.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<ApplicationErrorRecord, "id">),
    }));

    const groups: Record<string, { count: number; recentMessage: string; lastSeen: string }> = {};

    recentErrors.forEach((err) => {
      const code = err.code || "INTERNAL_ERROR";
      if (!groups[code]) {
        groups[code] = {
          count: 0,
          recentMessage: err.message,
          lastSeen: err.timestamp,
        };
      }
      groups[code].count++;
    });

    const groupedErrors = Object.entries(groups).map(([code, g]) => ({
      code,
      count: g.count,
      recentMessage: g.recentMessage,
      lastSeen: g.lastSeen,
    }));

    groupedErrors.sort((a, b) => b.count - a.count);

    return { groupedErrors, recentErrors };
  } catch (error: any) {
    const isQuotaExceeded =
      error?.code === 8 ||
      String(error?.message).toLowerCase().includes("quota exceeded") ||
      String(error?.message).includes("RESOURCE_EXHAUSTED");

    console.warn("Failed to load admin errors:", error);
    return {
      groupedErrors: [],
      recentErrors: [],
      systemNotice: {
        type: "warning",
        message: isQuotaExceeded
          ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Error log stream is paused until quota resets at 00:00 UTC."
          : `Error log query failed: ${error?.message || "Unknown error"}`,
      },
    };
  }
}
