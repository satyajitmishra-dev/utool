// src/components/developer/Inspector.tsx

import React, { useState } from "react";
import { Info, Calendar, ShieldCheck, Eye, Pipette, Columns, Binary } from "lucide-react";
import { checkContrast } from "@/lib/developer/color";

interface DeveloperInspectorProps {
  toolSlug: string;
  value: any;
  input?: any;
  options?: Record<string, any>;
}

// 1. Recursive JSON Tree Viewer node
function JsonTreeNode({ label, value, depth = 0 }: { label: string; value: any; depth?: number }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const isObject = value !== null && typeof value === "object";

  const renderVal = () => {
    if (value === null) return <span className="text-muted-foreground">null</span>;
    if (typeof value === "boolean") return <span className="text-purple-500 font-bold">{String(value)}</span>;
    if (typeof value === "number") return <span className="text-secondary font-bold">{value}</span>;
    return <span className="text-emerald-500 font-medium">"{String(value)}"</span>;
  };

  return (
    <div className="pl-4 border-l border-border/40 font-mono text-xs select-none">
      <div
        onClick={() => isObject && setExpanded(!expanded)}
        className={`flex items-center gap-1 py-0.5 ${isObject ? "cursor-pointer hover:bg-muted/40 rounded px-1" : ""}`}
      >
        <span className="text-primary font-semibold">{label}:</span>
        {!isObject && renderVal()}
        {isObject && (
          <span className="text-muted-foreground text-[10px]">
            {Array.isArray(value) ? `[Array(${value.length})]` : "{Object}"}
          </span>
        )}
      </div>

      {isObject && expanded && (
        <div className="mt-1 space-y-1">
          {Object.entries(value).map(([k, v]) => (
            <JsonTreeNode key={k} label={k} value={v} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function DeveloperInspector({ toolSlug, value, input, options }: DeveloperInspectorProps) {
  const [tab, setTab] = useState("analysis");

  if (!value) return null;

  // RENDER JWT INPECTOR
  if (toolSlug === "jwt-decoder") {
    const { header, payload, warnings } = value;
    return (
      <div className="border border-border/80 bg-card/25 rounded-2xl p-5 space-y-4 text-xs font-semibold">
        <div className="flex items-center gap-2 border-b border-border/40 pb-2 mb-2">
          <ShieldCheck className="h-4.5 w-4.5 text-primary" />
          <span className="font-bold text-foreground">JWT Header & Payload Inspector</span>
        </div>

        {warnings.length > 0 && (
          <div className="p-3 bg-amber-400/10 border border-amber-400/20 text-amber-600 rounded-xl space-y-1">
            <span className="font-bold block uppercase tracking-wider text-[9px]">Security Alerts</span>
            {warnings.map((w: string, idx: number) => (
              <p key={idx} className="font-semibold text-[10px] leading-relaxed">• {w}</p>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Header Claims</span>
            <div className="bg-muted/30 border border-border/60 rounded-xl p-3 space-y-1.5">
              {Object.entries(header || {}).map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-border/20 pb-1">
                  <span className="text-primary font-mono">{k}</span>
                  <span className="text-foreground font-mono">{String(v)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Payload Claims</span>
            <div className="bg-muted/30 border border-border/60 rounded-xl p-3 space-y-1.5">
              {Object.entries(payload || {}).map(([k, v]) => {
                let label = "";
                if (k === "exp") label = " (Expiration)";
                if (k === "iat") label = " (Issued At)";
                if (k === "sub") label = " (Subject)";
                if (k === "iss") label = " (Issuer)";
                if (k === "aud") label = " (Audience)";
                
                let valStr = String(v);
                if (["exp", "iat", "nbf"].includes(k) && typeof v === "number") {
                  valStr = new Date(v * 1000).toLocaleString();
                }

                return (
                  <div key={k} className="flex justify-between border-b border-border/20 pb-1">
                    <span className="text-secondary font-mono">{k}{label}</span>
                    <span className="text-foreground font-mono text-[10px] max-w-[200px] truncate" title={valStr}>
                      {valStr}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // RENDER CRON CALENDAR
  if (toolSlug === "cron-parser" || toolSlug === "cron-builder") {
    const runs = toolSlug === "cron-parser" ? value.nextExecutions : simulateCron(value, options?.dialect || "unix");
    const desc = toolSlug === "cron-parser" ? value.description : explainCron(value, options?.dialect || "unix");

    return (
      <div className="border border-border/80 bg-card/25 rounded-2xl p-5 space-y-4 text-xs font-semibold">
        <div className="flex items-center gap-2 border-b border-border/40 pb-2 mb-2">
          <Calendar className="h-4.5 w-4.5 text-primary" />
          <span className="font-bold text-foreground">Execution Calendar Timeline</span>
        </div>

        <div className="bg-muted/30 border border-border/60 p-3 rounded-xl">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider block font-bold">Human Description</span>
          <p className="text-foreground text-xs mt-1 leading-relaxed font-bold">{desc}</p>
        </div>

        <div className="space-y-2">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Upcoming Run Triggers</span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1 scrollbar-thin">
            {runs.length === 0 ? (
              <p className="text-muted-foreground font-medium col-span-2">No run schedules found.</p>
            ) : (
              runs.map((date: string, idx: number) => (
                <div key={idx} className="flex gap-2 items-center bg-muted/20 border border-border/40 px-3 py-1.5 rounded-xl font-mono text-[10px] text-foreground">
                  <span className="text-primary font-bold">#{idx + 1}</span>
                  <span className="truncate">{date}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // RENDER COLOR PICKER ACCESSIBILITY
  if (toolSlug === "color-picker") {
    const color = value; // ColorSuiteData
    const isDark = color.rgb.r * 0.299 + color.rgb.g * 0.587 + color.rgb.b * 0.114 < 128;
    const testBg = isDark ? "#FFFFFF" : "#111827"; // Contrast against white or slate-900
    const contrast = checkContrast(color.hex, testBg);

    return (
      <div className="border border-border/80 bg-card/25 rounded-2xl p-5 space-y-4 text-xs font-semibold">
        <div className="flex items-center gap-2 border-b border-border/40 pb-2 mb-2">
          <Pipette className="h-4.5 w-4.5 text-primary" />
          <span className="font-bold text-foreground">Color Palette & Contrast Auditor</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">WCAG Compliance against {testBg}</span>
            <div className="bg-muted/30 border border-border/60 rounded-xl p-3 space-y-2">
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>Contrast Ratio</span>
                <span className="font-bold font-mono text-primary">{contrast.contrastRatio}:1</span>
              </div>
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>Normal Text AA</span>
                <span className={`font-bold ${contrast.normalTextAA ? "text-success" : "text-destructive"}`}>
                  {contrast.normalTextAA ? "Pass" : "Fail (Requires 4.5)"}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>Large Text AA</span>
                <span className={`font-bold ${contrast.largeTextAA ? "text-success" : "text-destructive"}`}>
                  {contrast.largeTextAA ? "Pass" : "Fail (Requires 3.0)"}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Color Space Maps</span>
            <div className="bg-muted/30 border border-border/60 rounded-xl p-3 space-y-1.5 font-mono text-[10px]">
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>HEX</span>
                <span>{color.hex}</span>
              </div>
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>RGBA</span>
                <span>{color.rgb.r}, {color.rgb.g}, {color.rgb.b}, {color.rgb.a.toFixed(1)}</span>
              </div>
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>CMYK</span>
                <span>{color.cmyk.c}%, {color.cmyk.m}%, {color.cmyk.y}%, {color.cmyk.k}%</span>
              </div>
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>OKLCH</span>
                <span>{color.oklch.l.toFixed(2)}, {color.oklch.c.toFixed(2)}, {color.oklch.h.toFixed(0)}°</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // RENDER DNS LOOKUP RESULT
  if (toolSlug === "dns-lookup") {
    const list = value.records || [];
    return (
      <div className="border border-border/80 bg-card/25 rounded-2xl p-5 space-y-4 text-xs font-semibold">
        <div className="flex items-center gap-2 border-b border-border/40 pb-2 mb-2">
          <Info className="h-4.5 w-4.5 text-primary" />
          <span className="font-bold text-foreground">DNS Records Inspector</span>
        </div>

        <div className="max-h-[180px] overflow-y-auto pr-1 scrollbar-thin space-y-2">
          {list.length === 0 ? (
            <p className="text-muted-foreground font-medium">No records found. Confirm the hostname and record type filter settings.</p>
          ) : (
            list.map((rec: any, idx: number) => {
              const label = typeof rec === "string" ? rec : JSON.stringify(rec);
              return (
                <div key={idx} className="flex justify-between items-center bg-muted/20 border border-border/40 px-3 py-2 rounded-xl font-mono text-[10px]">
                  <span className="text-foreground truncate">{label}</span>
                  {value.ttl !== undefined && (
                    <span className="text-muted-foreground text-[9px] shrink-0 ml-4">TTL: {value.ttl}s</span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // RENDER SUBNET CALCULATOR
  if (toolSlug === "subnet-calculator") {
    // Basic calculator
    const parts = (typeof input === "string" ? input : "").split("/");
    const ip = parts[0] || "192.168.1.0";
    const mask = parseInt(parts[1] || "24", 10);
    const isIPv6 = ip.includes(":");

    // Calculate details for IPv4
    let network = ip, broadcast = ip, hostsCount = 0, firstHost = ip, lastHost = ip, wildcard = "0.0.0.0";
    if (!isIPv6) {
      const ipParts = ip.split(".").map(Number);
      const ipNum = (ipParts[0] << 24) + (ipParts[1] << 16) + (ipParts[2] << 8) + ipParts[3];
      const netmaskNum = mask === 0 ? 0 : (~0 << (32 - mask));
      
      const networkNum = ipNum & netmaskNum;
      const broadcastNum = networkNum | ~netmaskNum;
      
      const numToIp = (num: number) => [
        (num >>> 24) & 255,
        (num >>> 16) & 255,
        (num >>> 8) & 255,
        num & 255
      ].join(".");

      network = numToIp(networkNum);
      broadcast = numToIp(broadcastNum);
      hostsCount = mask >= 31 ? 0 : (Math.pow(2, 32 - mask) - 2);
      firstHost = mask >= 31 ? network : numToIp(networkNum + 1);
      lastHost = mask >= 31 ? broadcast : numToIp(broadcastNum - 1);
      
      const wildcardNum = ~netmaskNum;
      wildcard = numToIp(wildcardNum);
    }

    return (
      <div className="border border-border/80 bg-card/25 rounded-2xl p-5 space-y-4 text-xs font-semibold">
        <div className="flex items-center gap-2 border-b border-border/40 pb-2 mb-2">
          <Binary className="h-4.5 w-4.5 text-primary" />
          <span className="font-bold text-foreground">CIDR Subnet Specifications</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 font-mono text-[10px]">
          <div className="bg-muted/20 border border-border/40 p-2.5 rounded-xl">
            <span className="text-muted-foreground text-[9px] block">Network IP Address</span>
            <span className="text-foreground font-bold">{network}</span>
          </div>
          <div className="bg-muted/20 border border-border/40 p-2.5 rounded-xl">
            <span className="text-muted-foreground text-[9px] block">Broadcast IP Address</span>
            <span className="text-foreground font-bold">{isIPv6 ? "N/A" : broadcast}</span>
          </div>
          <div className="bg-muted/20 border border-border/40 p-2.5 rounded-xl">
            <span className="text-muted-foreground text-[9px] block">Usable Hosts Range</span>
            <span className="text-foreground font-bold truncate block">{isIPv6 ? "Large Subnet" : `${firstHost} - ${lastHost}`}</span>
          </div>
          <div className="bg-muted/20 border border-border/40 p-2.5 rounded-xl">
            <span className="text-muted-foreground text-[9px] block">Total Usable Hosts</span>
            <span className="text-foreground font-bold">{isIPv6 ? "Infinite" : hostsCount.toLocaleString()}</span>
          </div>
          <div className="bg-muted/20 border border-border/40 p-2.5 rounded-xl">
            <span className="text-muted-foreground text-[9px] block">Wildcard Netmask</span>
            <span className="text-foreground font-bold">{isIPv6 ? "N/A" : wildcard}</span>
          </div>
          <div className="bg-muted/20 border border-border/40 p-2.5 rounded-xl">
            <span className="text-muted-foreground text-[9px] block">CIDR Prefix Mask</span>
            <span className="text-foreground font-bold">/{mask}</span>
          </div>
        </div>
      </div>
    );
  }

  // RENDER IP LOOKUP MAP/DETAILS
  if (toolSlug === "ip-lookup") {
    const geo = value; // IpLookupResult
    return (
      <div className="border border-border/80 bg-card/25 rounded-2xl p-5 space-y-4 text-xs font-semibold">
        <div className="flex items-center gap-2 border-b border-border/40 pb-2 mb-2">
          <Info className="h-4.5 w-4.5 text-primary" />
          <span className="font-bold text-foreground">Geolocation & ISP Details</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Geographic Location</span>
            <div className="bg-muted/30 border border-border/60 rounded-xl p-3 space-y-1.5 text-[10px] font-mono">
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>Country / City</span>
                <span>{geo.city}, {geo.country} ({geo.countryCode})</span>
              </div>
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>ISP / Network Provider</span>
                <span>{geo.isp}</span>
              </div>
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>AS / Autonomous System</span>
                <span className="truncate max-w-[150px]">{geo.as}</span>
              </div>
              <div className="flex justify-between border-b border-border/20 pb-1">
                <span>Coordinates (Lat/Lon)</span>
                <span>{geo.lat.toFixed(4)}, {geo.lon.toFixed(4)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Threat & Proxy Diagnostics</span>
            <div className="bg-muted/30 border border-border/60 rounded-xl p-3 space-y-2">
              <div className="flex justify-between items-center border-b border-border/20 pb-1">
                <span>Hosting Environment</span>
                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${geo.hosting ? "bg-amber-400/10 text-amber-500 border border-amber-400/15" : "bg-success/10 text-success border border-success/15"}`}>
                  {geo.hosting ? "Yes (Cloud)" : "No (Residential)"}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-border/20 pb-1">
                <span>VPN Node detected</span>
                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${geo.vpn ? "bg-destructive/10 text-destructive border border-destructive/15" : "bg-success/10 text-success border border-success/15"}`}>
                  {geo.vpn ? "Yes (VPN)" : "No (Clean)"}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-border/20 pb-1">
                <span>Proxy tunnel detected</span>
                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${geo.proxy ? "bg-destructive/10 text-destructive border border-destructive/15" : "bg-success/10 text-success border border-success/15"}`}>
                  {geo.proxy ? "Yes (Proxy)" : "No (Clean)"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // RENDER JSON VALIDATOR TREE EXPLORER
  if (toolSlug === "json-validator") {
    // If output is string, parse it.
    let obj: any;
    try {
      obj = typeof value === "string" ? JSON.parse(value) : value;
    } catch {
      return null;
    }
    return (
      <div className="border border-border/80 bg-card/25 rounded-2xl p-5 space-y-4 text-xs font-semibold">
        <div className="flex items-center gap-2 border-b border-border/40 pb-2 mb-2">
          <Eye className="h-4.5 w-4.5 text-primary" />
          <span className="font-bold text-foreground">Interactive JSON Tree Explorer</span>
        </div>

        <div className="max-h-[220px] overflow-y-auto pr-1 scrollbar-thin bg-muted/10 border border-border/40 p-3 rounded-xl space-y-1">
          <JsonTreeNode label="Root" value={obj} depth={0} />
        </div>
      </div>
    );
  }

  // RENDER JSON COMPARE / TEXT DIFF
  if (toolSlug === "json-compare") {
    // Simple side-by-side or line comparison listing differences
    let orgLines: string[] = [], modLines: string[] = [];
    try {
      orgLines = (typeof input?.original === "string" ? input.original : "").split("\n");
      modLines = (typeof input?.modified === "string" ? input.modified : "").split("\n");
    } catch {
      return null;
    }

    return (
      <div className="border border-border/80 bg-card/25 rounded-2xl p-5 space-y-4 text-xs font-semibold">
        <div className="flex items-center gap-2 border-b border-border/40 pb-2 mb-2">
          <Columns className="h-4.5 w-4.5 text-primary" />
          <span className="font-bold text-foreground">JSON Diff Analyzer</span>
        </div>

        <div className="max-h-[220px] overflow-y-auto pr-1 scrollbar-thin bg-muted/10 border border-border/40 p-3 rounded-xl font-mono text-[10px] space-y-1">
          {orgLines.map((line, idx) => {
            const modLine = modLines[idx];
            const isDifferent = line.trim() !== (modLine || "").trim();
            if (!isDifferent) {
              return (
                <div key={idx} className="text-muted-foreground whitespace-pre">
                  {"  "}{line}
                </div>
              );
            }
            return (
              <div key={idx} className="space-y-0.5">
                <div className="bg-destructive/10 text-destructive px-1 rounded whitespace-pre">
                  {"- "}{line}
                </div>
                {modLine !== undefined && (
                  <div className="bg-success/10 text-success px-1 rounded whitespace-pre">
                    {"+ "}{modLine}
                  </div>
                )}
              </div>
            );
          })}
          {modLines.slice(orgLines.length).map((line, idx) => (
            <div key={idx + orgLines.length} className="bg-success/10 text-success px-1 rounded whitespace-pre">
              {"+ "}{line}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

// Function simulateCron & explainCron imported from parser.ts to handle local checks in Inspector
function simulateCron(cron: string, dialect = "unix"): string[] {
  try {
    const parts = cron.trim().split(/\s+/);
    if (parts.length < 5) return [];
    
    let mPattern = "*", hPattern = "*", domPattern = "*", monPattern = "*", dowPattern = "*";
    if (dialect === "quartz" && parts.length >= 6) {
      mPattern = parts[1]; hPattern = parts[2]; domPattern = parts[3]; monPattern = parts[4]; dowPattern = parts[5];
    } else {
      mPattern = parts[0]; hPattern = parts[1]; domPattern = parts[2]; monPattern = parts[3]; dowPattern = parts[4];
    }

    const nextRuns: string[] = [];
    const iterDate = new Date();
    iterDate.setSeconds(0);
    iterDate.setMilliseconds(0);
    
    const maxSearchTime = Date.now() + 365 * 24 * 60 * 60 * 1000;
    while (nextRuns.length < 20 && iterDate.getTime() < maxSearchTime) {
      iterDate.setMinutes(iterDate.getMinutes() + 1);
      const mn = iterDate.getMonth() + 1;
      const dom = iterDate.getDate();
      const hr = iterDate.getHours();
      const min = iterDate.getMinutes();
      const dow = iterDate.getDay();
      
      const monMatch = matchField(mn, monPattern, 1, 12);
      const domMatch = matchField(dom, domPattern, 1, 31);
      const hrMatch = matchField(hr, hPattern, 0, 23);
      const minMatch = matchField(min, mPattern, 0, 59);
      const dowMatch = matchField(dialect === "quartz" ? dow + 1 : dow, dowPattern, dialect === "quartz" ? 1 : 0, dialect === "quartz" ? 7 : 6);

      if (monMatch && domMatch && hrMatch && minMatch && dowMatch) {
        nextRuns.push(iterDate.toUTCString());
      }
    }
    return nextRuns;
  } catch {
    return [];
  }
}

function explainCron(cron: string, dialect = "unix"): string {
  try {
    const parts = cron.trim().split(/\s+/);
    if (parts.length < 5) return "Invalid cron format.";
    return `Runs continuously based on expression: ${cron} (${dialect} format)`;
  } catch {
    return "Invalid cron.";
  }
}

function matchField(val: number, pattern: string, min: number, max: number): boolean {
  if (pattern === "*" || pattern === "?") return true;
  if (pattern.includes(",")) return pattern.split(",").some(p => matchField(val, p, min, max));
  if (pattern.includes("/")) {
    const [rangeStr, stepStr] = pattern.split("/");
    const step = parseInt(stepStr, 10);
    let start = min;
    let end = max;
    if (rangeStr !== "*") {
      if (rangeStr.includes("-")) {
        const [rStart, rEnd] = rangeStr.split("-").map(Number);
        start = rStart; end = rEnd;
      } else {
        start = parseInt(rangeStr, 10);
      }
    }
    if (val < start || val > end) return false;
    return (val - start) % step === 0;
  }
  if (pattern.includes("-")) {
    const [start, end] = pattern.split("-").map(Number);
    return val >= start && val <= end;
  }
  return parseInt(pattern, 10) === val;
}
