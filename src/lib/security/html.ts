// src/lib/security/html.ts

// Named entities dictionary mapping characters to named codes
const ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
  "/": "&#x2F;",
  "`": "&grave;"
};

const UNESCAPE_MAP: Record<string, string> = {
  "amp": "&",
  "lt": "<",
  "gt": ">",
  "quot": "\"",
  "apos": "'",
  "x27": "'",
  "x2F": "/",
  "grave": "`",
  "nbsp": " "
};

export interface EncodeOptions {
  mode: "reserved" | "everything";
  format: "named" | "decimal" | "hex";
}

// HTML Entity Encoder
export function encodeHtmlEntities(text: string, options: EncodeOptions): string {
  let result = "";
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const code = text.charCodeAt(i);

    // Is it a reserved character?
    const isReserved = ESCAPE_MAP[char] !== undefined;

    if (options.mode === "reserved" && !isReserved) {
      result += char;
      continue;
    }

    // Determine encoding format output
    if (options.format === "named" && isReserved) {
      result += ESCAPE_MAP[char];
    } else if (options.format === "hex") {
      result += `&#x${code.toString(16).toUpperCase()};`;
    } else {
      result += `&#${code};`;
    }
  }

  return result;
}

// HTML Entity Decoder
export function decodeHtmlEntities(text: string): string {
  if (!text) return "";

  return text
    // 1. Hex entities decode: &#xHH; or &#xHHHH;
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return String.fromCharCode(code);
    })
    // 2. Decimal entities decode: &#DD; or &#DDDD;
    .replace(/&#([0-9]+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return String.fromCharCode(code);
    })
    // 3. Named entities decode: &named;
    .replace(/&([a-zA-Z0-9]+);/g, (match, name) => {
      const lowered = name.toLowerCase();
      if (UNESCAPE_MAP[lowered] !== undefined) {
        return UNESCAPE_MAP[lowered];
      }
      
      // Fallback: use DOM Parser in browser if available
      if (typeof window !== "undefined") {
        try {
          const doc = new DOMParser().parseFromString(match, "text/html");
          return doc.documentElement.textContent || match;
        } catch {
          return match;
        }
      }
      return match;
    });
}
