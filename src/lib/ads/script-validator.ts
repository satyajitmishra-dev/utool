import type { ManagedAdFormat, ParsedScriptDescriptor } from "./monetization-types";

export const APPROVED_AD_SCRIPT_HOSTS = [
  "pagead2.googlesyndication.com",
  "securepubads.g.doubleclick.net",
  "contextual.media.net",
  "abscloud.org",
  "bauval.org",
  "araplhn.org",
];

export interface ScriptValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  parsedScript: ParsedScriptDescriptor | null;
  normalizedUrl: string | null;
}

/**
 * Safely parses an official external <script src="..."> tag WITHOUT executing it.
 * Never strips attributes from official scripts; reports attributes verbatim.
 */
export function parseExternalScriptTag(rawCode: string): ParsedScriptDescriptor | null {
  const trimmed = rawCode.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/<script\b([^>]*)>\s*<\/script>/i);
  if (!match) return null;

  const attrStr = match[1] || "";
  const attributes: Record<string, string> = {};
  let src = "";
  let isAsync = false;
  let isDefer = false;
  let dataCfAsync: string | undefined;
  let crossOrigin: string | undefined;

  const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = attrRegex.exec(attrStr)) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? "";
    if (key === "src") src = val.trim();
    else if (key === "async") isAsync = true;
    else if (key === "defer") isDefer = true;
    else if (key === "data-cfasync") {
      dataCfAsync = val;
      attributes["data-cfasync"] = val;
    } else if (key === "crossorigin") {
      crossOrigin = val;
      attributes["crossorigin"] = val;
    } else {
      attributes[m[1]] = val;
    }
  }

  if (!src) return null;

  return {
    src,
    async: isAsync,
    defer: isDefer,
    dataCfAsync,
    crossOrigin,
    attributes,
  };
}

export function isHostApproved(hostname: string, extraAllowedHosts: string[] = []): boolean {
  const host = hostname.toLowerCase();
  const all = [...APPROVED_AD_SCRIPT_HOSTS, ...extraAllowedHosts.map((h) => h.toLowerCase().trim()).filter(Boolean)];
  return all.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

export function validateAdPlacementConfig(params: {
  format: ManagedAdFormat;
  scriptCode?: string;
  destinationUrl?: string;
  adUnitId?: string;
  extraAllowedHosts?: string[];
}): ScriptValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  let parsedScript: ParsedScriptDescriptor | null = null;
  let normalizedUrl: string | null = null;

  if (params.format === "smartlink") {
    const rawUrl = (params.destinationUrl || "").trim();
    if (!rawUrl) {
      errors.push("Smartlink format requires an HTTPS destination URL.");
    } else {
      try {
        const u = new URL(rawUrl);
        if (u.protocol !== "https:") {
          errors.push("Smartlink destination URL must use HTTPS.");
        }
        normalizedUrl = u.toString();
        if (!isHostApproved(u.hostname, params.extraAllowedHosts)) {
          warnings.push(`Host "${u.hostname}" is not in the pre-approved list. Verify this URL is official from your ad network dashboard.`);
        }
      } catch {
        errors.push("Destination URL is not a valid URL.");
      }
    }
    if ((params.scriptCode || "").trim()) {
      warnings.push("Smartlink placements use Destination URL rather than script code.");
    }
    return { valid: errors.length === 0, errors, warnings, parsedScript: null, normalizedUrl };
  }

  if (params.format === "banner" || params.format === "native") {
    const hasScript = Boolean((params.scriptCode || "").trim());
    const hasUnitId = Boolean((params.adUnitId || "").trim());
    if (!hasScript && !hasUnitId) {
      warnings.push("No numeric AdSense slot ID or official script code configured yet.");
    }
    if (!hasScript) {
      return { valid: errors.length === 0, errors, warnings, parsedScript: null, normalizedUrl: null };
    }
  }

  const rawCode = (params.scriptCode || "").trim();
  if (!rawCode) {
    if (params.format === "popunder" || params.format === "social-bar" || params.format === "custom-script") {
      errors.push(`${params.format} format requires an official external <script src="..."></script> snippet.`);
    }
    return { valid: errors.length === 0, errors, warnings, parsedScript: null, normalizedUrl: null };
  }

  parsedScript = parseExternalScriptTag(rawCode);
  if (!parsedScript) {
    errors.push(
      'Script must contain a single external <script ... src="https://..."></script> tag. Arbitrary inline JavaScript is blocked from automatic execution for security.'
    );
    return { valid: false, errors, warnings, parsedScript: null, normalizedUrl: null };
  }

  try {
    const u = new URL(parsedScript.src);
    if (u.protocol !== "https:") {
      errors.push("Ad script source URL must use HTTPS.");
    }
    normalizedUrl = u.toString();
    if (!isHostApproved(u.hostname, params.extraAllowedHosts)) {
      warnings.push(
        `Script host "${u.hostname}" is not yet in the approved CSP/network allowlist. Add it to the network allowedHosts and next.config.ts CSP before publishing.`
      );
    }
  } catch {
    errors.push("Script src attribute is not a valid absolute URL.");
  }

  if (params.format === "popunder") {
    warnings.push("Popunder is a potentially disruptive format. Confirm Adsterra approval and review AdSense coexistence risk before activating.");
  } else if (params.format === "social-bar") {
    warnings.push("Social Bar displays floating overlays. Verify it does not cover tool controls or violate AdSense policies before activating.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    parsedScript,
    normalizedUrl,
  };
}
