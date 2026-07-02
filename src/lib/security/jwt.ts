// src/lib/security/jwt.ts

import { validateJwt } from "./validators";

export interface DecodedJwt {
  header: any;
  payload: any;
  signature: string;
  isExpired: boolean;
  isFuture: boolean;
  warnings: string[];
}

// Custom base64Url decoder for browser environment
export function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  try {
    // Decode with character escape support for UTF-8
    return decodeURIComponent(
      atob(base64)
        .split("")
        .map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
  } catch {
    return atob(base64);
  }
}

// Decode JWT without verification
export function decodeJwt(token: string): DecodedJwt | null {
  const validation = validateJwt(token);
  if (!validation.isValid || !validation.parsed) return null;

  try {
    const headerStr = base64UrlDecode(validation.parsed.header);
    const payloadStr = base64UrlDecode(validation.parsed.payload);

    const header = JSON.parse(headerStr);
    const payload = JSON.parse(payloadStr);
    const signature = validation.parsed.signature;

    const warnings: string[] = [];
    const now = Math.floor(Date.now() / 1000);

    let isExpired = false;
    let isFuture = false;

    // Check expiration claim
    if (payload.exp !== undefined) {
      if (now > payload.exp) {
        isExpired = true;
        warnings.push(`Token has expired on ${new Date(payload.exp * 1000).toLocaleString()}.`);
      }
    }

    // Check Issued At claim
    if (payload.iat !== undefined) {
      if (payload.iat > now) {
        isFuture = true;
        warnings.push(`Token is issued in the future (iat: ${payload.iat}).`);
      }
    }

    // Check Algorithm vulnerabilities
    const alg = header.alg ? header.alg.toLowerCase() : "";
    if (alg === "none") {
      warnings.push("Vulnerability Alert: Token uses 'none' algorithm. This is insecure.");
    } else if (alg === "hs256" || alg === "hs384" || alg === "hs512") {
      // standard warning for HMAC usage in public sites
      warnings.push("Info: Uses symmetric HMAC key. Client apps should not store the secret key.");
    }

    return {
      header,
      payload,
      signature,
      isExpired,
      isFuture,
      warnings
    };
  } catch (e) {
    return null;
  }
}

// Verify HMAC HS256/384/512 or RSA signature locally using Web Crypto Subtle
export async function verifyJwtSignature(
  token: string,
  secretOrPublicKey: string
): Promise<{ verified: boolean; message: string }> {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return { verified: false, message: "Invalid JWT structure." };
  }

  const headerObj = decodeJwt(token);
  if (!headerObj) {
    return { verified: false, message: "Could not decode JWT parts." };
  }

  const alg = (headerObj.header.alg || "").toUpperCase();
  const textEncoder = new TextEncoder();
  const data = textEncoder.encode(`${parts[0]}.${parts[1]}`);

  // Base64 signature decode
  let signatureBinStr: string;
  try {
    let sigBase64 = parts[2].replace(/-/g, "+").replace(/_/g, "/");
    while (sigBase64.length % 4) sigBase64 += "=";
    signatureBinStr = atob(sigBase64);
  } catch {
    return { verified: false, message: "Signature contains malformed Base64 URL format." };
  }

  const signature = new Uint8Array(signatureBinStr.length);
  for (let i = 0; i < signatureBinStr.length; i++) {
    signature[i] = signatureBinStr.charCodeAt(i);
  }

  try {
    if (alg.startsWith("HS")) {
      // Symmetric HMAC verification
      let hashAlg = "SHA-256";
      if (alg === "HS384") hashAlg = "SHA-384";
      if (alg === "HS512") hashAlg = "SHA-512";

      const keyData = textEncoder.encode(secretOrPublicKey);
      const cryptoKey = await window.crypto.subtle.importKey(
        "raw",
        keyData,
        { name: "HMAC", hash: { name: hashAlg } },
        false,
        ["verify"]
      );

      const isValid = await window.crypto.subtle.verify(
        "HMAC",
        cryptoKey,
        signature,
        data
      );

      return isValid
        ? { verified: true, message: `HMAC-${hashAlg} signature verified successfully!` }
        : { verified: false, message: "Invalid signature: Key mismatch." };
    }

    if (alg.startsWith("RS")) {
      // RSA public key signature verification
      let hashAlg = "SHA-256";
      if (alg === "RS384") hashAlg = "SHA-384";
      if (alg === "RS512") hashAlg = "SHA-512";

      // Parse public key from PEM string
      const pemHeader = "-----BEGIN PUBLIC KEY-----";
      const pemFooter = "-----END PUBLIC KEY-----";
      const cleanKey = secretOrPublicKey
        .replace(pemHeader, "")
        .replace(pemFooter, "")
        .replace(/\s+/g, "");

      let keyBinStr: string;
      try {
        keyBinStr = atob(cleanKey);
      } catch {
        return { verified: false, message: "Invalid Public Key: Not a valid base64 PEM key." };
      }

      const keyBuffer = new Uint8Array(keyBinStr.length);
      for (let i = 0; i < keyBinStr.length; i++) {
        keyBuffer[i] = keyBinStr.charCodeAt(i);
      }

      const cryptoKey = await window.crypto.subtle.importKey(
        "spki",
        keyBuffer,
        { name: "RSASSA-PKCS1-v1_5", hash: { name: hashAlg } },
        false,
        ["verify"]
      );

      const isValid = await window.crypto.subtle.verify(
        "RSASSA-PKCS1-v1_5",
        cryptoKey,
        signature,
        data
      );

      return isValid
        ? { verified: true, message: `RSASSA-PKCS1-v1_5 ${hashAlg} signature verified successfully!` }
        : { verified: false, message: "Signature verification failed: Public key mismatch." };
    }

    return { verified: false, message: `Verification not supported locally for algorithm ${alg}.` };
  } catch (e: any) {
    return { verified: false, message: `Crypto Error: ${e.message || "Failed importing/checking key."}` };
  }
}
