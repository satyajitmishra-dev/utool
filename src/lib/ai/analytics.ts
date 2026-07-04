const ANALYTICS_KEY = "utool_ai_local_analytics";

export interface AIAnalyticsEvent {
  toolId: string;
  timestamp: number;
  success: boolean;
  executionTime: number;
  provider: string;
  model: string;
  creditsUsed: number;
  tokensEstimated: number;
  errorType?: string;
}

export interface AISummaryMetrics {
  totalRequests: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  totalCreditsUsed: number;
  averageExecutionTime: number;
  toolUsageCounts: Record<string, number>;
  providerUsageCounts: Record<string, number>;
}

/**
 * Logs a new analytics event locally.
 */
export function logAIAnalyticsEvent(event: Omit<AIAnalyticsEvent, "timestamp">): void {
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY);
    const events: AIAnalyticsEvent[] = raw ? JSON.parse(raw) : [];
    
    events.push({
      ...event,
      timestamp: Date.now()
    });

    // Cap at 1000 items to avoid localStorage blowup
    if (events.length > 1000) {
      events.shift();
    }

    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(events));
  } catch (err) {
    console.error("Failed to log analytics:", err);
  }
}

/**
 * Aggregates logs into UI-friendly summary stats
 */
export function getAISummaryMetrics(): AISummaryMetrics {
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY);
    const events: AIAnalyticsEvent[] = raw ? JSON.parse(raw) : [];

    const totalRequests = events.length;
    const successCount = events.filter(e => e.success).length;
    const failureCount = totalRequests - successCount;
    const successRate = totalRequests > 0 ? (successCount / totalRequests) * 100 : 100;
    const totalCreditsUsed = events.reduce((sum, e) => sum + (e.success ? e.creditsUsed : 0), 0);
    const totalTime = events.reduce((sum, e) => sum + e.executionTime, 0);
    const averageExecutionTime = totalRequests > 0 ? totalTime / totalRequests : 0;

    const toolUsageCounts: Record<string, number> = {};
    const providerUsageCounts: Record<string, number> = {};

    for (const e of events) {
      toolUsageCounts[e.toolId] = (toolUsageCounts[e.toolId] || 0) + 1;
      providerUsageCounts[e.provider] = (providerUsageCounts[e.provider] || 0) + 1;
    }

    return {
      totalRequests,
      successCount,
      failureCount,
      successRate,
      totalCreditsUsed,
      averageExecutionTime,
      toolUsageCounts,
      providerUsageCounts
    };
  } catch (err) {
    return {
      totalRequests: 0,
      successCount: 0,
      failureCount: 0,
      successRate: 100,
      totalCreditsUsed: 0,
      averageExecutionTime: 0,
      toolUsageCounts: {},
      providerUsageCounts: {}
    };
  }
}
