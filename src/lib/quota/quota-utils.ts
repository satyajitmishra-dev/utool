export function getUTCOfToday(): string {
  return new Date().toISOString().split("T")[0];
}

export function getSecondsUntilUTCMidnight(): number {
  const now = new Date();
  const midnight = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0, 0, 0, 0
  ));
  return Math.max(1, Math.floor((midnight.getTime() - now.getTime()) / 1000));
}

export function getNextUTCMidnightISO(): string {
  const now = new Date();
  const midnight = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0, 0, 0, 0
  ));
  return midnight.toISOString();
}

export function generateUUID(): string {
  if (typeof window !== "undefined" && window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  
  // Custom fallback generator
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getClientDeviceDetails(): { ip: string | null; userAgent: string | null } {
  if (typeof window === "undefined") {
    return { ip: null, userAgent: null };
  }
  return {
    ip: null, // Fetched server-side from headers
    userAgent: window.navigator.userAgent,
  };
}

export function isSameUTCDay(dateA: string, dateB: string): boolean {
  try {
    const d1 = dateA.split("T")[0];
    const d2 = dateB.split("T")[0];
    return d1 === d2;
  } catch (_) {
    return false;
  }
}
