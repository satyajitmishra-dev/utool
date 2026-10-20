// src/app/api/admin/analytics/route.ts

import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { getAdminOverviewMetrics } from "@/services/admin-metrics.service";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user || !(await isAdmin(user.uid))) {
      return NextResponse.json({ error: "Permission Denied" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const rangeParam = searchParams.get("range") || "7d";
    const range = (["24h", "7d", "30d", "all"].includes(rangeParam) ? rangeParam : "7d") as "24h" | "7d" | "30d" | "all";

    const overview = await getAdminOverviewMetrics(range);

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers: overview.users.totalRegistered,
        freeUsers: overview.users.totalRegistered - (overview.users.proSubscribers + overview.users.enterpriseSubscribers),
        proUsers: overview.users.proSubscribers,
        enterpriseUsers: overview.users.enterpriseSubscribers,
        newUsersToday: overview.users.newRegistrationsInRange,
        activeUsersToday: overview.users.activeUsersInRange,
        totalExecutions: overview.executions.total,
        successfulExecutions: overview.executions.successful,
        failedExecutions: overview.executions.failed,
        successRatePercent: overview.executions.successRatePercent,
        failureRatePercent: overview.executions.failureRatePercent,
        averageDurationMs: overview.executions.averageDurationMs,
        p95DurationMs: overview.executions.p95DurationMs,
        apiRequestsTotal: overview.api.totalRequests,
        apiErrorCount: overview.api.errorCount,
        reviewsTotal: overview.reviews.total,
        averageRating: overview.reviews.averageRating,
        topTools: overview.topTools,
        highestFailureTools: overview.highestFailureTools,
        coverage: overview.coverage,
        timezone: overview.timezone,
        generatedAt: overview.generatedAt,
        systemNotice: overview.systemNotice,
      },
    });
  } catch (error: any) {
    console.error("GET admin analytics error:", error);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
