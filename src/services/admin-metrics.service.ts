// src/services/admin-metrics.service.ts

import { adminDb } from "@/lib/firebase-admin";
import { DailyMetricsSummary, ToolExecutionRecord, ApplicationErrorRecord } from "@/lib/observability/types";
import { TOOL_REGISTRY, FUNCTIONAL_SLUGS } from "@/config/tool-registry";
import { getQuotaLimitsSettings } from "@/lib/quota/quota-server";
import { getUTCOfToday } from "@/lib/quota/quota-utils";
import { isQuotaExceededError, normalizeUserQuota, toDateSafe, toISOStringSafe } from "@/lib/admin/helpers";

export interface TimeRangeFilter {
  range: "24h" | "7d" | "30d" | "all";
}

export interface AdminToolMetric {
  toolId: string;
  name: string;
  executions: number;
  count: number; // alias for AnalyticsPanel
  failures: number;
  failureRatePercent: number;
}

export interface AdminOverviewStats {
  timeRange: "24h" | "7d" | "30d" | "all";
  generatedAt: string;
  timezone: string;
  users: {
    totalRegistered: number;
    newRegistrationsInRange: number;
    activeUsersToday: number;
    activeUsersInRange: number;
    monthlyActiveUsers: number;
    suspendedUsers: number;
    freeUsers: number;
    proSubscribers: number;
    enterpriseSubscribers: number;
    activatedUsers: number; // >= 1 recorded tool run
    storageUsedBytes: number;
    truncated: boolean;
  };
  executions: {
    total: number;
    successful: number;
    failed: number;
    successRatePercent: number | null;
    failureRatePercent: number | null;
    averageDurationMs: number | null;
    p95DurationMs: number | null;
    source: "telemetry" | "none";
  };
  quotaActivity: {
    totalExecutionsInRange: number;
    failedExecutionsInRange: number;
    creditsConsumedToday: number;
    aiCreditsConsumedToday: number;
    aiRequestsToday: number;
    quotaDisabled: boolean;
    maintenanceMode: boolean;
    manualResetTime: string | null;
  };
  revenue: {
    byCurrency: Record<string, number>;
    primaryCurrency: string;
    primaryTotal: number;
    paidTransactions: number;
    failedTransactions: number;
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
  topTools: AdminToolMetric[];
  highestFailureTools: AdminToolMetric[];
  topCountries: { country: string; count: number }[];
  charts: {
    growthChartData: { date: string; count: number; cumulative: number }[];
    conversionFunnel: { name: string; count: number; percent: number }[];
  };
  coverage: {
    instrumentedToolsCount: number;
    totalRegisteredTools: number;
    functionalToolsCount: number;
    coveragePercent: number;
  };
  systemNotice?: {
    type: "warning" | "error";
    message: string;
  };
}

function calculateP95(sortedValues: number[]): number | null {
  if (sortedValues.length === 0) return null;
  const index = Math.ceil(0.95 * sortedValues.length) - 1;
  return sortedValues[Math.max(0, index)];
}

function getBaseToolsCount(): number {
  return TOOL_REGISTRY.filter((t) => !t.intentVariant).length;
}

function buildEmptyOverview(
  range: "24h" | "7d" | "30d" | "all",
  now: Date,
  timezone: string,
  systemNotice?: AdminOverviewStats["systemNotice"]
): AdminOverviewStats {
  const baseToolsCount = getBaseToolsCount();
  return {
    timeRange: range,
    generatedAt: now.toISOString(),
    timezone,
    systemNotice,
    users: {
      totalRegistered: 0,
      newRegistrationsInRange: 0,
      activeUsersToday: 0,
      activeUsersInRange: 0,
      monthlyActiveUsers: 0,
      suspendedUsers: 0,
      freeUsers: 0,
      proSubscribers: 0,
      enterpriseSubscribers: 0,
      activatedUsers: 0,
      storageUsedBytes: 0,
      truncated: false,
    },
    executions: {
      total: 0,
      successful: 0,
      failed: 0,
      successRatePercent: null,
      failureRatePercent: null,
      averageDurationMs: null,
      p95DurationMs: null,
      source: "none",
    },
    quotaActivity: {
      totalExecutionsInRange: 0,
      failedExecutionsInRange: 0,
      creditsConsumedToday: 0,
      aiCreditsConsumedToday: 0,
      aiRequestsToday: 0,
      quotaDisabled: false,
      maintenanceMode: false,
      manualResetTime: null,
    },
    revenue: {
      byCurrency: {},
      primaryCurrency: "INR",
      primaryTotal: 0,
      paidTransactions: 0,
      failedTransactions: 0,
    },
    api: { totalRequests: 0, errorCount: 0, errorRatePercent: null },
    reviews: { total: 0, averageRating: null, fiveStarCount: 0 },
    topTools: [],
    highestFailureTools: [],
    topCountries: [],
    charts: {
      growthChartData: [],
      conversionFunnel: [],
    },
    coverage: {
      instrumentedToolsCount: 0,
      totalRegisteredTools: baseToolsCount,
      functionalToolsCount: FUNCTIONAL_SLUGS.size,
      coveragePercent: 0,
    },
  };
}

export async function getAdminOverviewMetrics(
  range: "24h" | "7d" | "30d" | "all" = "7d"
): Promise<AdminOverviewStats> {
  const now = new Date();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  if (!adminDb) {
    return buildEmptyOverview(range, now, timezone, {
      type: "error",
      message: "Firebase Admin is not configured or initialized in this environment.",
    });
  }

  try {
    const todayStr = getUTCOfToday();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    let startDate: Date | null = null;
    let startDateStr: string | null = null;
    if (range === "24h") {
      startDate = oneDayAgo;
    } else if (range === "7d") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === "30d") {
      startDate = thirtyDaysAgo;
    } else {
      startDate = null; // All time: no date cutoff
    }
    if (startDate) {
      startDateStr = startDate.toISOString().split("T")[0];
    }

    const notices: string[] = [];

    // 0. Quota settings (safe fallback)
    let quotaSettings = null;
    try {
      quotaSettings = await getQuotaLimitsSettings();
    } catch (err) {
      if (isQuotaExceededError(err)) throw err;
      notices.push("Quota limit settings could not be read; using defaults.");
    }

    // 1. Telemetry rollups (`daily_metrics`)
    let totalExecutions = 0;
    let successfulExecutions = 0;
    let failedExecutions = 0;
    let totalDurationMs = 0;
    let apiRequestsTotal = 0;
    let apiErrorsTotal = 0;

    const toolExecMap: Record<string, number> = {};
    const toolFailMap: Record<string, number> = {};

    const dailyMetricsQuery = startDateStr
      ? adminDb.collection("daily_metrics").where("date", ">=", startDateStr)
      : adminDb.collection("daily_metrics");
    const dailyMetricsSnap = await dailyMetricsQuery.get();

    dailyMetricsSnap.docs.forEach((doc) => {
      const d = doc.data() as Partial<DailyMetricsSummary>;
      totalExecutions += Number(d.totalExecutions) || 0;
      successfulExecutions += Number(d.successfulExecutions) || 0;
      failedExecutions += Number(d.failedExecutions) || 0;
      totalDurationMs += Number(d.totalDurationMs) || 0;
      apiRequestsTotal += Number(d.apiRequestsTotal) || 0;
      apiErrorsTotal += Number(d.errorsTotal) || 0;

      if (d.toolExecutionCounts) {
        for (const [toolId, count] of Object.entries(d.toolExecutionCounts)) {
          toolExecMap[toolId] = (toolExecMap[toolId] || 0) + (Number(count) || 0);
        }
      }
      if (d.toolFailureCounts) {
        for (const [toolId, count] of Object.entries(d.toolFailureCounts)) {
          toolFailMap[toolId] = (toolFailMap[toolId] || 0) + (Number(count) || 0);
        }
      }
    });

    // 1b. Quota consumption rollups (`analytics_daily`)
    let quotaExecsInRange = 0;
    let quotaFailsInRange = 0;
    let creditsConsumedToday = 0;
    let aiCreditsConsumedToday = 0;
    let aiRequestsToday = 0;
    const quotaToolMap: Record<string, number> = {};

    try {
      const analyticsDailyQuery = startDateStr
        ? adminDb.collection("analytics_daily").where("date", ">=", startDateStr)
        : adminDb.collection("analytics_daily");
      const analyticsDailySnap = await analyticsDailyQuery.get();

      analyticsDailySnap.docs.forEach((doc) => {
        const d = doc.data();
        const docDate = String(d.date || doc.id);
        quotaExecsInRange += Number(d.totalExecutions) || 0;
        quotaFailsInRange += Number(d.failedExecutions) || 0;

        if (docDate === todayStr) {
          creditsConsumedToday += Number(d.creditsUsed) || 0;
          aiCreditsConsumedToday += Number(d.aiCreditsUsed) || 0;
          aiRequestsToday += Number(d.aiRequests) || 0;
        }

        if (d.toolUsage && typeof d.toolUsage === "object") {
          for (const [toolId, count] of Object.entries(d.toolUsage)) {
            quotaToolMap[toolId] = (quotaToolMap[toolId] || 0) + (Number(count) || 0);
          }
        }
      });
    } catch (err) {
      console.warn("[admin-metrics] Failed to read analytics_daily:", err);
    }

    // 2. Recent executions for p95 duration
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
        .filter((d): d is number => typeof d === "number" && Number.isFinite(d) && d > 0)
        .sort((a, b) => a - b);

      p95DurationMs = calculateP95(durations);
    } catch {
      // Composite index may not be deployed yet; keep null honestly
    }

    // 3. User Accounts (exact total via count(), bounded doc scan up to 2000 for distributions)
    let exactTotalUsers = 0;
    let totalUsersLoaded = 0;
    let usersTruncated = false;
    let newUsersInRange = 0;
    let activeUsersToday = 0;
    let activeUsersInRange = 0;
    let monthlyActiveUsers = 0;
    let suspendedUsers = 0;
    let proCount = 0;
    let entCount = 0;
    let activatedUsers = 0;
    let storageUsedBytes = 0;
    const countryCounts: Record<string, number> = {};

    // Prepare 30-day registration growth buckets
    const growthBuckets: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      growthBuckets[d.toISOString().split("T")[0]] = 0;
    }
    let usersBeforeWindow = 0;

    try {
      const USER_SCAN_LIMIT = 2000;
      const [countSnap, usersSnap] = await Promise.all([
        adminDb.collection("users").count().get().catch(() => null),
        adminDb.collection("users").limit(USER_SCAN_LIMIT).get(),
      ]);

      totalUsersLoaded = usersSnap.size;
      exactTotalUsers = countSnap ? countSnap.data().count : usersSnap.size;
      usersTruncated = exactTotalUsers > totalUsersLoaded;
      if (usersTruncated) {
        notices.push(
          `User distribution metrics reflect the first ${totalUsersLoaded.toLocaleString()} of ${exactTotalUsers.toLocaleString()} accounts.`
        );
      }

      const windowStartDateStr = Object.keys(growthBuckets)[0];

      usersSnap.docs.forEach((doc) => {
        const u = doc.data();
        const normalizedQuota = normalizeUserQuota(u, quotaSettings, todayStr);

        if (normalizedQuota.tier === "pro") proCount++;
        else if (normalizedQuota.tier === "enterprise") entCount++;

        if (String(u.status || "active").toLowerCase() === "suspended") suspendedUsers++;
        if (normalizedQuota.totalUses > 0) activatedUsers++;
        storageUsedBytes += normalizedQuota.storageUsedBytes;

        if (typeof u.country === "string" && u.country.trim()) {
          const code = u.country.trim().toUpperCase();
          countryCounts[code] = (countryCounts[code] || 0) + 1;
        }

        const createdAt = toDateSafe(u.createdAt);
        const lastActiveAt = toDateSafe(u.lastActiveAt);

        if (createdAt) {
          if (!startDate || createdAt >= startDate) newUsersInRange++;
          const createdDay = createdAt.toISOString().split("T")[0];
          if (createdDay in growthBuckets) {
            growthBuckets[createdDay]++;
          } else if (createdDay < windowStartDateStr) {
            usersBeforeWindow++;
          }
        }

        if (lastActiveAt) {
          if (lastActiveAt >= oneDayAgo) activeUsersToday++;
          if (lastActiveAt >= thirtyDaysAgo) monthlyActiveUsers++;
          if (!startDate || lastActiveAt >= startDate) activeUsersInRange++;
        }
      });
    } catch (err) {
      if (isQuotaExceededError(err)) throw err;
      console.warn("[admin-metrics] Failed to load users aggregation:", err);
      notices.push("User account metrics could not be loaded completely.");
    }

    let runningCumulative = usersBeforeWindow;
    const growthChartData = Object.entries(growthBuckets).map(([date, count]) => {
      runningCumulative += count;
      return { date, count, cumulative: runningCumulative };
    });

    const topCountries = Object.entries(countryCounts)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // 4. Billing & Revenue (`billing_history` in major units, INR default; plus legacy `invoices` in cents if any)
    const revenueByCurrency: Record<string, number> = {};
    let paidTransactions = 0;
    let failedTransactions = 0;

    try {
      const billingSnap = await adminDb.collection("billing_history").limit(2000).get();
      billingSnap.docs.forEach((doc) => {
        const b = doc.data();
        const createdAt = toDateSafe(b.createdAt);
        if (startDate && createdAt && createdAt < startDate) return;

        const status = String(b.status || "").toLowerCase();
        const currency = String(b.currency || "INR").toUpperCase();
        const amount = Number(b.amount) || 0;

        if (status === "paid" || status === "captured" || status === "succeeded") {
          paidTransactions++;
          revenueByCurrency[currency] = (revenueByCurrency[currency] || 0) + amount;
        } else if (status === "failed") {
          failedTransactions++;
        }
      });
    } catch (err) {
      console.warn("[admin-metrics] Failed to read billing_history:", err);
    }

    try {
      const legacyInvSnap = await adminDb.collection("invoices").limit(500).get();
      legacyInvSnap.docs.forEach((doc) => {
        const inv = doc.data();
        const createdAt = toDateSafe(inv.createdAt);
        if (startDate && createdAt && createdAt < startDate) return;

        const status = String(inv.status || "").toLowerCase();
        const currency = String(inv.currency || "USD").toUpperCase();
        // Legacy seed/invoices stored amounts in minor units (cents)
        const amountMajor = (Number(inv.amount) || 0) / 100;

        if (status === "paid") {
          paidTransactions++;
          revenueByCurrency[currency] = (revenueByCurrency[currency] || 0) + amountMajor;
        } else if (status === "failed") {
          failedTransactions++;
        }
      });
    } catch {
      // Optional legacy collection
    }

    const currencyEntries = Object.entries(revenueByCurrency).sort((a, b) => b[1] - a[1]);
    const primaryCurrency = currencyEntries.length > 0 ? currencyEntries[0][0] : "INR";
    const primaryTotal = currencyEntries.length > 0 ? parseFloat(currencyEntries[0][1].toFixed(2)) : 0;

    // 5. Reviews count and average rating (only valid numeric ratings 1-5)
    let reviewsTotal = 0;
    let reviewsAvg: number | null = null;
    let fiveStarReviews = 0;
    try {
      const revSnap = await adminDb.collection("reviews").limit(1000).get();
      reviewsTotal = revSnap.size;
      if (reviewsTotal > 0) {
        let ratingSum = 0;
        let ratedCount = 0;
        revSnap.docs.forEach((doc) => {
          const r = doc.data();
          const rating = Number(r.rating);
          if (Number.isFinite(rating) && rating >= 1 && rating <= 5) {
            ratingSum += rating;
            ratedCount++;
            if (rating === 5) fiveStarReviews++;
          }
        });
        if (ratedCount > 0) {
          reviewsAvg = parseFloat((ratingSum / ratedCount).toFixed(1));
        }
      }
    } catch (err) {
      console.warn("[admin-metrics] Failed to load reviews aggregation:", err);
    }

    // 6. Tool rankings (merge telemetry + fallback quota tool usage counts without double-counting)
    const activeToolExecMap = Object.keys(toolExecMap).length > 0 ? toolExecMap : quotaToolMap;
    const toolStats: AdminToolMetric[] = Object.entries(activeToolExecMap).map(([toolId, count]) => {
      const failures = toolFailMap[toolId] || 0;
      const name = TOOL_REGISTRY.find((t) => t.slug === toolId)?.name || toolId;
      const failureRate = count > 0 ? parseFloat(((failures / count) * 100).toFixed(1)) : 0;
      return {
        toolId,
        name,
        executions: count,
        count,
        failures,
        failureRatePercent: failureRate,
      };
    });

    const topTools = [...toolStats].sort((a, b) => b.executions - a.executions).slice(0, 8);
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

    const baseToolsCount = getBaseToolsCount();
    const instrumentedCount = Object.keys(toolExecMap).length;
    const coveragePercent =
      FUNCTIONAL_SLUGS.size > 0
        ? parseFloat(Math.min(100, (instrumentedCount / FUNCTIONAL_SLUGS.size) * 100).toFixed(1))
        : 0;

    const paidUsers = proCount + entCount;
    const baseFunnel = exactTotalUsers > 0 ? exactTotalUsers : totalUsersLoaded;
    const conversionFunnel = [
      { name: "Registered Users", count: baseFunnel, percent: baseFunnel > 0 ? 100 : 0 },
      {
        name: "Activated (1+ Tool Run)",
        count: activatedUsers,
        percent: baseFunnel > 0 ? parseFloat(((activatedUsers / baseFunnel) * 100).toFixed(1)) : 0,
      },
      {
        name: "Paid Subscribers",
        count: paidUsers,
        percent: baseFunnel > 0 ? parseFloat(((paidUsers / baseFunnel) * 100).toFixed(1)) : 0,
      },
    ];

    const freeUsers = Math.max(0, exactTotalUsers - paidUsers);

    return {
      timeRange: range,
      generatedAt: now.toISOString(),
      timezone,
      users: {
        totalRegistered: exactTotalUsers,
        newRegistrationsInRange: newUsersInRange,
        activeUsersToday,
        activeUsersInRange,
        monthlyActiveUsers,
        suspendedUsers,
        freeUsers,
        proSubscribers: proCount,
        enterpriseSubscribers: entCount,
        activatedUsers,
        storageUsedBytes,
        truncated: usersTruncated,
      },
      executions: {
        total: totalExecutions,
        successful: successfulExecutions,
        failed: failedExecutions,
        successRatePercent: successRate,
        failureRatePercent: failureRate,
        averageDurationMs: avgDuration,
        p95DurationMs,
        source: dailyMetricsSnap.size > 0 ? "telemetry" : "none",
      },
      quotaActivity: {
        totalExecutionsInRange: quotaExecsInRange,
        failedExecutionsInRange: quotaFailsInRange,
        creditsConsumedToday,
        aiCreditsConsumedToday,
        aiRequestsToday,
        quotaDisabled: Boolean(quotaSettings?.quotaDisabled),
        maintenanceMode: Boolean(quotaSettings?.maintenanceMode),
        manualResetTime: quotaSettings?.manualResetTime || null,
      },
      revenue: {
        byCurrency: revenueByCurrency,
        primaryCurrency,
        primaryTotal,
        paidTransactions,
        failedTransactions,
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
      topCountries,
      charts: {
        growthChartData,
        conversionFunnel,
      },
      coverage: {
        instrumentedToolsCount: instrumentedCount,
        totalRegisteredTools: baseToolsCount,
        functionalToolsCount: FUNCTIONAL_SLUGS.size,
        coveragePercent,
      },
      systemNotice:
        notices.length > 0
          ? { type: "warning", message: notices.join(" ") }
          : undefined,
    };
  } catch (error: any) {
    const quotaHit = isQuotaExceededError(error);
    console.warn("Firestore error while computing admin metrics:", error?.message || error);

    return buildEmptyOverview(range, now, timezone, {
      type: "warning",
      message: quotaHit
        ? "Google Cloud Firestore quota exceeded (RESOURCE_EXHAUSTED). Daily free-tier operation limits have been reached until 00:00 UTC or plan upgrade."
        : `Database telemetry temporarily unavailable: ${error?.message || "Unknown database error"}`,
    });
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
  if (!adminDb) {
    return {
      groupedErrors: [],
      recentErrors: [],
      systemNotice: {
        type: "error",
        message: "Firebase Admin is not configured in this environment.",
      },
    };
  }

  try {
    const errorsSnap = await adminDb
      .collection("application_errors")
      .orderBy("timestamp", "desc")
      .limit(100)
      .get();

    const recentErrors: ApplicationErrorRecord[] = errorsSnap.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        correlationId: data.correlationId || doc.id,
        code: data.code || "INTERNAL_ERROR",
        message: data.message || "Unknown error",
        safeUserMessage: data.safeUserMessage || "An unexpected error occurred.",
        route: data.route,
        toolId: data.toolId,
        userId: data.userId ?? null,
        stackTrace: data.stackTrace,
        diagnosticDetails: data.diagnosticDetails,
        timestamp: toISOStringSafe(data.timestamp) || new Date(0).toISOString(),
        status: data.status || "open",
      } as ApplicationErrorRecord;
    });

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

    const groupedErrors = Object.entries(groups)
      .map(([code, g]) => ({
        code,
        count: g.count,
        recentMessage: g.recentMessage,
        lastSeen: g.lastSeen,
      }))
      .sort((a, b) => b.count - a.count);

    return { groupedErrors, recentErrors };
  } catch (error: any) {
    const quotaHit = isQuotaExceededError(error);
    console.warn("Failed to load admin errors:", error);
    return {
      groupedErrors: [],
      recentErrors: [],
      systemNotice: {
        type: "warning",
        message: quotaHit
          ? "Firestore daily quota exceeded (RESOURCE_EXHAUSTED). Error log stream is paused until quota resets at 00:00 UTC."
          : `Error log query failed: ${error?.message || "Unknown error"}`,
      },
    };
  }
}
