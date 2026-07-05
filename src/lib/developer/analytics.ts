// src/lib/developer/analytics.ts

export interface ToolAnalytics {
  toolSlug: string;
  runCount: number;
  totalTimeMs: number;
  successCount: number;
  failureCount: number;
  copyCount: number;
  downloadCount: number;
  maxFileSize: number;
}

const ANALYTICS_KEY = "utool_developer_suite_analytics";

export function getDeveloperAnalytics(): Record<string, ToolAnalytics> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function trackToolExecution(
  toolSlug: string,
  timeMs: number,
  isSuccess: boolean,
  fileSize = 0
): void {
  if (typeof window === "undefined") return;
  try {
    const data = getDeveloperAnalytics();
    const current = data[toolSlug] || {
      toolSlug,
      runCount: 0,
      totalTimeMs: 0,
      successCount: 0,
      failureCount: 0,
      copyCount: 0,
      downloadCount: 0,
      maxFileSize: 0
    };

    current.runCount++;
    current.totalTimeMs += timeMs;
    if (isSuccess) current.successCount++;
    else current.failureCount++;
    if (fileSize > current.maxFileSize) current.maxFileSize = fileSize;

    data[toolSlug] = current;
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("Failed to write developer analytics:", err);
  }
}

export function trackToolInteraction(toolSlug: string, type: "copy" | "download"): void {
  if (typeof window === "undefined") return;
  try {
    const data = getDeveloperAnalytics();
    const current = data[toolSlug] || {
      toolSlug,
      runCount: 0,
      totalTimeMs: 0,
      successCount: 0,
      failureCount: 0,
      copyCount: 0,
      downloadCount: 0,
      maxFileSize: 0
    };

    if (type === "copy") current.copyCount++;
    if (type === "download") current.downloadCount++;

    data[toolSlug] = current;
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("Failed to write developer interaction:", err);
  }
}
