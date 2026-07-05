// src/lib/developer/converter.ts

import * as yaml from "js-yaml";

// --- JSON to XML Converter ---
export function jsonToXml(
  jsonText: string,
  options: { rootName: string; pretty: boolean; indentSize: number }
): string {
  const parsed = JSON.parse(jsonText.trim());
  const indentSize = options.indentSize || 2;
  
  const escapeXml = (unsafe: any) => {
    return String(unsafe)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  };

  const pad = (depth: number) => (options.pretty ? " ".repeat(depth * indentSize) : "");
  const nl = () => (options.pretty ? "\n" : "");

  const buildXml = (val: any, nodeName: string, depth: number): string => {
    if (val === null || val === undefined) {
      return `${pad(depth)}<${nodeName}/>`;
    }

    if (typeof val !== "object") {
      // Primitive node
      return `${pad(depth)}<${nodeName}>${escapeXml(val)}</${nodeName}>`;
    }

    if (Array.isArray(val)) {
      // Array node: render each element with nodeName
      return val.map(item => buildXml(item, nodeName, depth)).join(nl());
    }

    // Object node: extract attributes first (keys starting with '@')
    const attrs: string[] = [];
    const children: { key: string; val: any }[] = [];

    for (const key of Object.keys(val)) {
      if (key.startsWith("@")) {
        attrs.push(`${key.substring(1)}="${escapeXml(val[key])}"`);
      } else {
        children.push({ key, val: val[key] });
      }
    }

    const attrStr = attrs.length > 0 ? " " + attrs.join(" ") : "";

    if (children.length === 0) {
      return `${pad(depth)}<${nodeName}${attrStr}/>`;
    }

    const renderedChildren = children
      .map(child => buildXml(child.val, child.key, depth + 1))
      .join(nl());

    return `${pad(depth)}<${nodeName}${attrStr}>${nl()}${renderedChildren}${nl()}${pad(depth)}</${nodeName}>`;
  };

  const xmlContent = buildXml(parsed, options.rootName || "root", 0);
  return `<?xml version="1.0" encoding="UTF-8"?>${nl()}${xmlContent}`;
}

// --- JSON to YAML Converter ---
export function jsonToYaml(
  jsonText: string,
  options: { indentSize: number }
): string {
  const parsed = JSON.parse(jsonText.trim());
  return yaml.dump(parsed, {
    indent: options.indentSize || 2,
    noRefs: true // Don't use duplicate anchor references
  });
}
