// src/app/api/admin/analytics/route.ts

import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth-server";
import { getAdminContext } from "@/lib/admin/helpers";
import { getAdminOverviewMetrics } from "@/services/admin-metrics.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminCtx = await getAdminContext(user.uid, user.email);
    if (!adminCtx.isAuthorized) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const rangeParam = searchParams.get("range") || "7d";
    const range = (["24h", "7d", "30d", "all"].includes(rangeParam) ? rangeParam : "7d") as
      | "24h"
      | "7d"
      | "30d"
      | "all";

    const overview = await getAdminOverviewMetrics(range);
    const conversionRate =
      overview.users.totalRegistered > 0
        ? parseFloat(
            (
              ((overview.users.proSubscribers + overview.users.enterpriseSubscribers) /
                overview.users.totalRegistered) *
              100
            ).toFixed(1)
          )
        : 0;

    return NextResponse.json({
      success: true,
      overview,
      stats: {
        totalUsers: overview.users.totalRegistered,
        freeUsers: overview.users.freeUsers,
        proUsers: overview.users.proSubscribers,
        enterpriseUsers: overview.users.enterpriseSubscribers,
        suspendedUsers: overview.users.suspendedUsers,
        newUsersToday: overview.users.newRegistrationsInRange,
        activeUsersToday: overview.users.activeUsersToday,
        activeUsersInRange: overview.users.activeUsersInRange,
        monthlyActiveUsers: overview.users.monthlyActiveUsers,
        activatedUsers: overview.users.activatedUsers,
        storageUsedBytes: overview.users.storageUsedBytes,
        usersTruncated: overview.users.truncated,
        totalExecutions: overview.executions.total,
        successfulExecutions: overview.executions.successful,
        failedExecutions: overview.executions.failed,
        successRatePercent: overview.executions.successRatePercent,
        failureRatePercent: overview.executions.failureRatePercent,
        averageDurationMs: overview.executions.averageDurationMs,
        p95DurationMs: overview.executions.p95DurationMs,
        quotaExecutionsInRange: overview.quotaActivity.totalExecutionsInRange,
        quotaFailuresInRange: overview.quotaActivity.failedExecutionsInRange,
        creditsConsumedToday: overview.quotaActivity.creditsConsumedToday,
        aiCreditsConsumedToday: overview.quotaActivity.aiCreditsConsumedToday,
        aiRequestsToday: overview.quotaActivity.aiRequestsToday,
        quotaDisabled: overview.quotaActivity.quotaDisabled,
        maintenanceMode: overview.quotaActivity.maintenanceMode,
        manualResetTime: overview.quotaActivity.manualResetTime,
        revenueByCurrency: overview.revenue.byCurrency,
        revenueSummary: overview.revenue.primaryTotal,
        revenueCurrency: overview.revenue.primaryCurrency,
        paidTransactions: overview.revenue.paidTransactions,
        failedTransactions: overview.revenue.failedTransactions,
        conversionRate,
        apiRequestsTotal: overview.api.totalRequests,
        apiErrorCount: overview.api.errorCount,
        apiErrorRatePercent: overview.api.errorRatePercent,
        reviewsTotal: overview.reviews.total,
        averageRating: overview.reviews.averageRating,
        fiveStarCount: overview.reviews.fiveStarCount,
        topTools: overview.topTools,
        highestFailureTools: overview.highestFailureTools,
        topCountries: overview.topCountries,
        coverage: overview.coverage,
        timezone: overview.timezone,
        generatedAt: overview.generatedAt,
        systemNotice: overview.systemNotice,
      },
      charts: overview.charts,
    });
  } catch (error: any) {
    console.error("GET admin analytics error:", error);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
