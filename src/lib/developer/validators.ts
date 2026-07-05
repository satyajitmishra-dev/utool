// src/lib/developer/validators.ts

import { makeError, DeveloperError } from "./errors";

// 1. JSON Validator
export function validateJSON(text: string): { isValid: boolean; error?: DeveloperError; parsed?: any } {
  const trimmed = text.trim();
  if (!trimmed) {
    return { isValid: false, error: makeError("Empty input.", "Please enter a valid JSON string.") };
  }
  try {
    const parsed = JSON.parse(trimmed);
    return { isValid: true, parsed };
  } catch (err: any) {
    const errMsg = err.message || "";
    let line = 1;
    let column = 1;
    let position = -1;

    const posMatch = errMsg.match(/position (\d+)/);
    if (posMatch) {
      position = parseInt(posMatch[1], 10);
      const lines = text.substring(0, position).split("\n");
      line = lines.length;
      column = (lines[lines.length - 1] || "").length + 1;
    }

    const lineColMatch = errMsg.match(/line (\d+) column (\d+)/);
    if (lineColMatch) {
      line = parseInt(lineColMatch[1], 10);
      column = parseInt(lineColMatch[2], 10);
    }

    return {
      isValid: false,
      error: makeError(
        `JSON Syntax Error: ${errMsg}`,
        "Ensure all keys and values are double-quoted, commas separate properties, and brackets match.",
        line,
        column
      )
    };
  }
}

// 2. JWT Validator
export function validateJWT(token: string): { isValid: boolean; error?: DeveloperError } {
  const trimmed = token.trim();
  if (!trimmed) {
    return { isValid: false, error: makeError("Empty input.", "Please paste your JWT string.") };
  }
  const parts = trimmed.split(".");
  if (parts.length !== 3) {
    return {
      isValid: false,
      error: makeError(
        "Invalid JWT format.",
        "A JSON Web Token must contain exactly 3 dot-separated Base64Url segments (Header, Payload, and Signature)."
      )
    };
  }
  return { isValid: true };
}

// 3. Cron Validator
export function validateCron(expression: string, dialect: string = "unix"): { isValid: boolean; error?: DeveloperError } {
  const trimmed = expression.trim().replace(/\s+/g, " ");
  if (!trimmed) {
    return { isValid: false, error: makeError("Empty cron expression.", "Please supply a cron schedule expression.") };
  }
  const parts = trimmed.split(" ");
  const fieldCount = parts.length;

  if (dialect === "unix" && fieldCount !== 5) {
    return {
      isValid: false,
      error: makeError(
        `Standard Unix cron expects 5 fields. Found ${fieldCount}.`,
        "Unix format requires: 'minute hour day-of-month month day-of-week'."
      )
    };
  }

  if (dialect === "quartz" && (fieldCount < 6 || fieldCount > 7)) {
    return {
      isValid: false,
      error: makeError(
        `Quartz cron expects 6 or 7 fields. Found ${fieldCount}.`,
        "Quartz format requires: 'second minute hour day-of-month month day-of-week [year]'."
      )
    };
  }

  // Simple field validation check (ranges/characters)
  const cronRegex = /^[0-9\/*,\-?LW#]+$/;
  for (let i = 0; i < parts.length; i++) {
    const field = parts[i];
    if (field !== "*" && field !== "?" && !cronRegex.test(field)) {
      return {
        isValid: false,
        error: makeError(
          `Invalid character in field ${i + 1}: "${field}"`,
          "Fields can only contain numbers, asterisks (*), intervals (/), ranges (-), commas (,), or placeholders (?, L, W, #)."
        )
      };
    }
  }

  return { isValid: true };
}

// 4. CIDR Subnet Validator
export function validateSubnet(cidr: string): { isValid: boolean; error?: DeveloperError; ip?: string; mask?: number; isIPv6?: boolean } {
  const trimmed = cidr.trim();
  if (!trimmed) {
    return { isValid: false, error: makeError("Empty input.", "Please enter an IP subnet in CIDR notation (e.g., 192.168.1.0/24).") };
  }

  const parts = trimmed.split("/");
  if (parts.length !== 2) {
    return {
      isValid: false,
      error: makeError(
        "Invalid CIDR notation format.",
        "Ensure your subnet is formatted as IP/Prefix (e.g. 192.168.1.0/24 or fd00::/64)."
      )
    };
  }

  const ip = parts[0];
  const maskStr = parts[1];
  const mask = parseInt(maskStr, 10);

  if (isNaN(mask)) {
    return { isValid: false, error: makeError("Invalid subnet mask.", "Subnet prefix must be an integer.") };
  }

  const isIPv6 = ip.includes(":");

  if (isIPv6) {
    if (mask < 0 || mask > 128) {
      return { isValid: false, error: makeError("IPv6 prefix out of bounds.", "IPv6 CIDR mask must be between 0 and 128.") };
    }
    // Simple IPv6 check
    const ipv6Regex = /^([0-9a-fA-F]{0,4}:){1,7}[0-9a-fA-F]{0,4}$/;
    if (!ipv6Regex.test(ip) && ip !== "::") {
      return { isValid: false, error: makeError("Malformed IPv6 address.", "Verify the structure of your IPv6 address.") };
    }
  } else {
    if (mask < 0 || mask > 32) {
      return { isValid: false, error: makeError("IPv4 prefix out of bounds.", "IPv4 CIDR mask must be between 0 and 32.") };
    }
    const ipParts = ip.split(".");
    if (ipParts.length !== 4) {
      return { isValid: false, error: makeError("Malformed IPv4 address.", "IPv4 address must contain 4 dot-separated octets.") };
    }
    for (const part of ipParts) {
      const num = parseInt(part, 10);
      if (isNaN(num) || num < 0 || num > 255) {
        return { isValid: false, error: makeError("IPv4 octet out of bounds.", "Each IPv4 address octet must be between 0 and 255.") };
      }
    }
  }

  return { isValid: true, ip, mask, isIPv6 };
}

// 5. Domain Validator
export function validateDomain(domain: string): { isValid: boolean; error?: DeveloperError } {
  const trimmed = domain.trim();
  if (!trimmed) {
    return { isValid: false, error: makeError("Empty domain input.", "Please provide a valid hostname domain to search.") };
  }
  const domainRegex = /^([a-zA-Z0-9]+(-[a-zA-Z0-9]+)*\.)+[a-zA-Z]{2,}$/;
  if (!domainRegex.test(trimmed)) {
    return {
      isValid: false,
      error: makeError(
        "Malformed domain/hostname.",
        "Enter a clean host address without paths or protocols (e.g. google.com, not https://google.com/)."
      )
    };
  }
  return { isValid: true };
}

// 6. IP Address Validator
export function validateIPAddress(ip: string): { isValid: boolean; error?: DeveloperError; isIPv6?: boolean } {
  const trimmed = ip.trim();
  if (!trimmed) {
    return { isValid: false, error: makeError("Empty IP input.", "Please enter an IPv4 or IPv6 address.") };
  }

  const isIPv6 = trimmed.includes(":");
  if (isIPv6) {
    const ipv6Regex = /^([0-9a-fA-F]{0,4}:){1,7}[0-9a-fA-F]{0,4}$/;
    if (!ipv6Regex.test(trimmed) && trimmed !== "::") {
      return { isValid: false, error: makeError("Invalid IPv6 structure.", "Verify the notation format of your IPv6 address.") };
    }
  } else {
    const ipParts = trimmed.split(".");
    if (ipParts.length !== 4) {
      return { isValid: false, error: makeError("Invalid IPv4 structure.", "Verify the dot-separated notation format of your IPv4 address.") };
    }
    for (const part of ipParts) {
      const num = parseInt(part, 10);
      if (isNaN(num) || num < 0 || num > 255) {
        return { isValid: false, error: makeError("IPv4 octet range error.", "Verify that all 4 IP segments are between 0 and 255.") };
      }
    }
  }
  return { isValid: true, isIPv6 };
}
