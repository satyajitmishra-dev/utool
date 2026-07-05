// src/lib/developer/generator.ts

// Helper: Base64Url Encode
export function base64UrlEncode(input: ArrayBuffer | string): string {
  let binary = "";
  if (typeof input === "string") {
    // UTF-8 string encoding safe
    const utf8Str = unescape(encodeURIComponent(input));
    binary = btoa(utf8Str);
  } else {
    const bytes = new Uint8Array(input);
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    binary = btoa(binary);
  }
  return binary.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

// --- JWT Generator ---
export async function generateJwt(
  claims: Record<string, any>,
  secret: string,
  algorithm: "HS256" | "HS384" | "HS512" = "HS256"
): Promise<string> {
  const header = {
    alg: algorithm,
    typ: "JWT"
  };

  const headerB64 = base64UrlEncode(JSON.stringify(header));
  const payloadB64 = base64UrlEncode(JSON.stringify(claims));
  const signingInput = `${headerB64}.${payloadB64}`;

  // Get matching hash algorithm string
  let hashAlg = "SHA-256";
  if (algorithm === "HS384") hashAlg = "SHA-384";
  else if (algorithm === "HS512") hashAlg = "SHA-512";

  const encoder = new TextEncoder();
  const secretData = encoder.encode(secret);
  const signInputData = encoder.encode(signingInput);

  // Import key into Web Crypto API
  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    secretData,
    {
      name: "HMAC",
      hash: { name: hashAlg }
    },
    false,
    ["sign"]
  );

  // Sign token payload
  const signatureBuffer = await window.crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    signInputData
  );

  const signatureB64 = base64UrlEncode(signatureBuffer);
  return `${signingInput}.${signatureB64}`;
}

// --- Cron Compiler ---
export interface CronBuilderState {
  minuteMode: string; // "every", "interval", "exact"
  minuteValue: string;
  hourMode: string;
  hourValue: string;
  domMode: string;
  domValue: string;
  monthMode: string;
  monthValue: string;
  dowMode: string;
  dowValue: string;
  yearValue?: string;
}

export function compileCron(state: CronBuilderState, dialect: "unix" | "quartz" = "unix"): string {
  const getField = (mode: string, val: string, def: string) => {
    if (mode === "every") return "*";
    if (mode === "interval") return `*/${val || "1"}`;
    return val || def;
  };

  const min = getField(state.minuteMode, state.minuteValue, "0");
  const hr = getField(state.hourMode, state.hourValue, "0");
  const dom = getField(state.domMode, state.domValue, "*");
  const mon = getField(state.monthMode, state.monthValue, "*");
  const dow = getField(state.dowMode, state.dowValue, "*");

  if (dialect === "quartz") {
    // Quartz format: second minute hour day-of-month month day-of-week [year]
    // Quartz requires day-of-month or day-of-week to be "?" if the other is set
    const qDom = dom === "*" && dow !== "*" ? "?" : dom;
    const qDow = dow === "*" && dom !== "*" ? "?" : dow;
    const yr = state.yearValue || "*";
    return `0 ${min} ${hr} ${qDom} ${mon} ${qDow} ${yr}`;
  }

  // Unix format: minute hour day-of-month month day-of-week
  return `${min} ${hr} ${dom} ${mon} ${dow}`;
}
