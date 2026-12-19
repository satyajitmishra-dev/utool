/**
 * Matches a pathname against simple wildcard patterns like "*", "/", "/blog/*", "/tools/*".
 */
export function matchesRoutePattern(pathname: string, pattern: string): boolean {
  const cleanPattern = pattern.trim();
  if (!cleanPattern) return false;
  if (cleanPattern === "*") return true;
  if (cleanPattern.endsWith("/*")) {
    const prefix = cleanPattern.slice(0, -1); // keeps trailing slash
    return pathname === cleanPattern.slice(0, -2) || pathname.startsWith(prefix);
  }
  if (cleanPattern.endsWith("*")) {
    const prefix = cleanPattern.slice(0, -1);
    return pathname.startsWith(prefix);
  }
  if (cleanPattern === "/") {
    return pathname === "/";
  }
  return pathname === cleanPattern || pathname.startsWith(`${cleanPattern}/`);
}

export function isPlacementEligibleForRoute(
  pathname: string,
  targetRoutes: string[],
  placementExcludedRoutes: string[],
  globalExcludedRoutes: string[]
): boolean {
  if (globalExcludedRoutes.some((pattern) => matchesRoutePattern(pathname, pattern))) {
    return false;
  }
  if (placementExcludedRoutes.some((pattern) => matchesRoutePattern(pathname, pattern))) {
    return false;
  }
  if (!targetRoutes || targetRoutes.length === 0) return false;
  return targetRoutes.some((pattern) => matchesRoutePattern(pathname, pattern));
}

export function isPlacementWithinSchedule(startAt: string | null, endAt: string | null, nowMs = Date.now()): boolean {
  if (startAt) {
    const start = new Date(startAt).getTime();
    if (!Number.isNaN(start) && nowMs < start) return false;
  }
  if (endAt) {
    const end = new Date(endAt).getTime();
    if (!Number.isNaN(end) && nowMs > end) return false;
  }
  return true;
}
