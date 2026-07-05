// src/lib/developer/parser.ts

// --- Base64Url Decoder ---
export function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  return decodeURIComponent(
    atob(base64)
      .split("")
      .map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
}

// --- JWT Decoder ---
export interface DecodedJwt {
  header: any;
  payload: any;
  signature: string;
  warnings: string[];
}

export function decodeJwt(token: string): DecodedJwt {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid JWT format. Must contain 3 dot-separated segments.");
  }

  const header = JSON.parse(base64UrlDecode(parts[0]));
  const payload = JSON.parse(base64UrlDecode(parts[1]));
  const signature = parts[2];
  const warnings: string[] = [];

  // Expiration check
  if (payload.exp) {
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp < now) {
      warnings.push(`Token has expired. Expiration time (exp) was ${new Date(payload.exp * 1000).toISOString()}.`);
    }
  }

  // Algorithm safety warning
  if (header.alg === "none") {
    warnings.push("Algorithm set to 'none'. This is highly insecure and vulnerable to authentication bypass.");
  } else if (header.alg === "HS256" && (!payload.sub || payload.sub.length < 4)) {
    warnings.push("Subject claim (sub) is empty or too short. Recommended to use secure values.");
  }

  return { header, payload, signature, warnings };
}

// --- Cron Parser & Simulator ---
export interface CronExecutionResult {
  description: string;
  nextExecutions: string[];
}

// Check if a specific value matches a cron field pattern
function matchField(val: number, pattern: string, min: number, max: number): boolean {
  if (pattern === "*" || pattern === "?") return true;
  
  // List separation
  if (pattern.includes(",")) {
    return pattern.split(",").some(p => matchField(val, p, min, max));
  }

  // Interval step, e.g. */5 or 2-10/3
  if (pattern.includes("/")) {
    const [rangeStr, stepStr] = pattern.split("/");
    const step = parseInt(stepStr, 10);
    let start = min;
    let end = max;

    if (rangeStr !== "*") {
      if (rangeStr.includes("-")) {
        const [rStart, rEnd] = rangeStr.split("-").map(Number);
        start = rStart;
        end = rEnd;
      } else {
        start = parseInt(rangeStr, 10);
      }
    }

    if (val < start || val > end) return false;
    return (val - start) % step === 0;
  }

  // Range bounds, e.g. 5-15
  if (pattern.includes("-")) {
    const [start, end] = pattern.split("-").map(Number);
    return val >= start && val <= end;
  }

  // Exact number match
  return parseInt(pattern, 10) === val;
}

// Parses fields and returns a human description string
export function explainCron(cron: string, dialect: string = "unix"): string {
  const parts = cron.trim().split(/\s+/);
  if (parts.length < 5) return "Invalid cron expression.";

  let m = "", h = "", dom = "", mon = "", dow = "", y = "";

  if (dialect === "quartz" && parts.length >= 6) {
    // Quartz: second minute hour day-of-month month day-of-week [year]
    m = parts[1];
    h = parts[2];
    dom = parts[3];
    mon = parts[4];
    dow = parts[5];
    y = parts[6] || "*";
  } else {
    // Unix: minute hour day-of-month month day-of-week
    m = parts[0];
    h = parts[1];
    dom = parts[2];
    mon = parts[3];
    dow = parts[4];
  }

  const translateField = (field: string, name: string, mapping?: Record<string, string>) => {
    if (field === "*" || field === "?") return `every ${name}`;
    if (field.includes("/")) {
      const [, step] = field.split("/");
      return `every ${step} ${name}s`;
    }
    if (field.includes("-")) {
      const [start, end] = field.split("-");
      const sVal = mapping ? mapping[start] || start : start;
      const eVal = mapping ? mapping[end] || end : end;
      return `from ${sVal} to ${eVal}`;
    }
    if (field.includes(",")) {
      const items = field.split(",").map(i => (mapping ? mapping[i] || i : i));
      return `on ${items.join(", ")}`;
    }
    return `at ${mapping ? mapping[field] || field : field}`;
  };

  const daysOfWeek: Record<string, string> = {
    "0": "Sunday", "1": "Monday", "2": "Tuesday", "3": "Wednesday", "4": "Thursday", "5": "Friday", "6": "Saturday", "7": "Sunday",
    "SUN": "Sunday", "MON": "Monday", "TUE": "Tuesday", "WED": "Wednesday", "THU": "Thursday", "FRI": "Friday", "SAT": "Saturday"
  };

  const months: Record<string, string> = {
    "1": "January", "2": "February", "3": "March", "4": "April", "5": "May", "6": "June", "7": "July", "8": "August", "9": "September", "10": "October", "11": "November", "12": "December",
    "JAN": "January", "FEB": "February", "MAR": "March", "APR": "April", "MAY": "May", "JUN": "June", "JUL": "July", "AUG": "August", "SEP": "September", "OCT": "October", "NOV": "November", "DEC": "December"
  };

  const mDesc = translateField(m, "minute");
  const hDesc = translateField(h, "hour");
  const domDesc = translateField(dom, "day of month");
  const monDesc = translateField(mon, "month", months);
  const dowDesc = translateField(dow, "day of week", daysOfWeek);

  return `Runs ${mDesc}, ${hDesc}, ${domDesc}, in ${monDesc}, ${dowDesc}${y ? `, during year ${y}` : ""}.`.replace(/ ,/g, ",");
}

// Simulates the next 20 execution times starting from Date.now()
export function simulateCron(cron: string, dialect: string = "unix", timezone: "UTC" | "Local" = "UTC"): string[] {
  const parts = cron.trim().split(/\s+/);
  if (parts.length < 5) return [];

  let mPattern = "*", hPattern = "*", domPattern = "*", monPattern = "*", dowPattern = "*", yPattern = "*";

  if (dialect === "quartz" && parts.length >= 6) {
    mPattern = parts[1];
    hPattern = parts[2];
    domPattern = parts[3];
    monPattern = parts[4];
    dowPattern = parts[5];
    yPattern = parts[6] || "*";
  } else {
    mPattern = parts[0];
    hPattern = parts[1];
    domPattern = parts[2];
    monPattern = parts[3];
    dowPattern = parts[4];
  }

  const nextRuns: string[] = [];
  const iterDate = new Date();
  
  // Set to start of current minute
  iterDate.setSeconds(0);
  iterDate.setMilliseconds(0);

  // Maximum search scope: 2 years forward to prevent infinite loops
  const maxSearchTime = Date.now() + 2 * 365 * 24 * 60 * 60 * 1000;

  while (nextRuns.length < 20 && iterDate.getTime() < maxSearchTime) {
    // Advance 1 minute
    iterDate.setMinutes(iterDate.getMinutes() + 1);

    const yr = iterDate.getFullYear();
    const mn = iterDate.getMonth() + 1; // 1-12
    const dom = iterDate.getDate(); // 1-31
    const hr = iterDate.getHours(); // 0-23
    const min = iterDate.getMinutes(); // 0-59
    const dow = iterDate.getDay(); // 0-6 (Sunday is 0)

    // Adjust month mappings for Dow if Quartz uses 1=Sunday, 7=Saturday
    let effectiveDow = dow;
    if (dialect === "quartz") {
      effectiveDow = dow + 1; // Quartz: 1 is Sunday, 2 is Monday...
    }

    const yrMatch = matchField(yr, yPattern, 2026, 2030);
    const monMatch = matchField(mn, monPattern, 1, 12);
    const domMatch = matchField(dom, domPattern, 1, 31);
    const hrMatch = matchField(hr, hPattern, 0, 23);
    const minMatch = matchField(min, mPattern, 0, 59);
    const dowMatch = matchField(effectiveDow, dowPattern, dialect === "quartz" ? 1 : 0, dialect === "quartz" ? 7 : 6);

    if (yrMatch && monMatch && domMatch && hrMatch && minMatch && dowMatch) {
      if (timezone === "UTC") {
        nextRuns.push(iterDate.toUTCString());
      } else {
        nextRuns.push(iterDate.toString());
      }
    }
  }

  return nextRuns;
}
