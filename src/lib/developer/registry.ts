// src/lib/developer/registry.ts

export type ToolCategory = "Converters" | "Validators" | "Formatters" | "Parsers" | "Generators" | "Network" | "Utilities";

export interface OptionSchema {
  key: string;
  label: string;
  type: "select" | "boolean" | "number" | "text" | "claims";
  default: any;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
}

export interface DeveloperToolConfig {
  slug: string;
  title: string;
  description: string;
  icon: string; // Lucide icon name
  category: ToolCategory;
  supportedInput: "text" | "file" | "image" | "cron" | "color" | "jwt" | "subnet" | "dns" | "ip" | "json" | "compare";
  supportedOutput: "text" | "file" | "image" | "json" | "xml" | "yaml" | "cron" | "color" | "subnet" | "dns" | "ip" | "diff";
  options: OptionSchema[];
  examples: { title: string; input: any; options?: Record<string, any> }[];
  faqs: { question: string; answer: string }[];
  relatedTools: string[];
}

export const DEVELOPER_TOOLS_REGISTRY: Record<string, DeveloperToolConfig> = {
  "base64-image-encoder": {
    slug: "base64-image-encoder",
    title: "Base64 Image Encoder",
    description: "Convert PNG, JPEG, WEBP, GIF, SVG, BMP, ICO, and HEIC images into Base64 strings or Data URIs locally.",
    icon: "Image",
    category: "Converters",
    supportedInput: "image",
    supportedOutput: "image",
    options: [],
    examples: [],
    faqs: [
      { question: "Is my image uploaded to the server?", answer: "No. All conversion and rendering occur entirely in your local browser sandbox, securing your private graphic assets." },
      { question: "What output formats are generated?", answer: "We generate Data URI (HTML/CSS friendly) and Raw Base64 string formats." }
    ],
    relatedTools: ["color-picker"]
  },
  "checksum-calculator": {
    slug: "checksum-calculator",
    title: "Checksum Calculator",
    description: "Calculate file or text checksum signatures locally using MD5, SHA-1, SHA-256, SHA-512, CRC-32, and CRC-64.",
    icon: "ShieldAlert",
    category: "Validators",
    supportedInput: "file",
    supportedOutput: "text",
    options: [
      {
        key: "algorithm",
        label: "Hash Algorithm",
        type: "select",
        default: "SHA-256",
        options: [
          { value: "MD5", label: "MD5" },
          { value: "SHA-1", label: "SHA-1" },
          { value: "SHA-224", label: "SHA-224" },
          { value: "SHA-256", label: "SHA-256" },
          { value: "SHA-384", label: "SHA-384" },
          { value: "SHA-512", label: "SHA-512" },
          { value: "CRC-32", label: "CRC-32" },
          { value: "CRC-64", label: "CRC-64" }
        ]
      },
      {
        key: "uppercase",
        label: "Uppercase Hash",
        type: "boolean",
        default: false
      }
    ],
    examples: [
      { title: "Standard Hello World hash", input: "Hello World", options: { algorithm: "SHA-256", uppercase: false } }
    ],
    faqs: [
      { question: "How are large files processed without freezing my screen?", answer: "We run a dedicated background Web Worker to slice and stream files in 10MB chunks, keeping memory utilization minimal." }
    ],
    relatedTools: ["json-validator"]
  },
  "color-picker": {
    slug: "color-picker",
    title: "Color Picker",
    description: "Pick colors, build gradients, view contrast ratios, and check WCAG AA/AAA accessibility compliance.",
    icon: "Pipette",
    category: "Utilities",
    supportedInput: "color",
    supportedOutput: "color",
    options: [],
    examples: [],
    faqs: [
      { question: "How does the EyeDropper API work?", answer: "If your browser supports the Chrome EyeDropper API, clicking pick color launches a native lens to select any pixel on your screen." }
    ],
    relatedTools: ["base64-image-encoder"]
  },
  "cron-builder": {
    slug: "cron-builder",
    title: "Cron Builder",
    description: "Construct scheduled cron jobs visually and inspect execution calendars.",
    icon: "Clock",
    category: "Generators",
    supportedInput: "cron",
    supportedOutput: "cron",
    options: [
      {
        key: "timezone",
        label: "Timezone",
        type: "select",
        default: "UTC",
        options: [
          { value: "UTC", label: "UTC" },
          { value: "Local", label: "System Local Time" }
        ]
      }
    ],
    examples: [],
    faqs: [
      { question: "What cron dialects are supported?", answer: "This builder outputs standard Unix 5-field and Quartz 6-field schedules." }
    ],
    relatedTools: ["cron-parser"]
  },
  "cron-parser": {
    slug: "cron-parser",
    title: "Cron Parser",
    description: "Translate cron expressions into human-readable schedules and view the next 20 execution times.",
    icon: "Calendar",
    category: "Parsers",
    supportedInput: "text",
    supportedOutput: "cron",
    options: [
      {
        key: "dialect",
        label: "Cron Format",
        type: "select",
        default: "unix",
        options: [
          { value: "unix", label: "Standard Unix (5 fields)" },
          { value: "quartz", label: "Quartz Scheduler (6/7 fields)" },
          { value: "aws", label: "AWS EventBridge Rules" },
          { value: "github", label: "GitHub Actions Workflow" }
        ]
      }
    ],
    examples: [
      { title: "Every 5 minutes", input: "*/5 * * * *", options: { dialect: "unix" } },
      { title: "Midnight every day (Quartz)", input: "0 0 0 * * ?", options: { dialect: "quartz" } }
    ],
    faqs: [
      { question: "Can it run offline?", answer: "Yes, our Cron translator performs all schedule mapping client-side without reaching external APIs." }
    ],
    relatedTools: ["cron-builder"]
  },
  "dns-lookup": {
    slug: "dns-lookup",
    title: "DNS Lookup Utility",
    description: "Perform A, AAAA, MX, TXT, CNAME, NS, SOA, SRV, CAA, and PTR queries with TTL values.",
    icon: "Network",
    category: "Network",
    supportedInput: "dns",
    supportedOutput: "dns",
    options: [],
    examples: [
      { title: "Google DNS record search", input: "google.com" }
    ],
    faqs: [
      { question: "Why does DNS lookup require an internet connection?", answer: "DNS resolvers must contact public nameservers to query active authority values, which cannot run purely local." }
    ],
    relatedTools: ["ip-lookup"]
  },
  "html-formatter": {
    slug: "html-formatter",
    title: "HTML Formatter & Minifier",
    description: "Format, beautify, pretty print, and compress HTML, XHTML, and XML markup templates.",
    icon: "Code",
    category: "Formatters",
    supportedInput: "text",
    supportedOutput: "text",
    options: [
      {
        key: "mode",
        label: "Operation Mode",
        type: "select",
        default: "pretty",
        options: [
          { value: "pretty", label: "Pretty Print" },
          { value: "minify", label: "Minify" }
        ]
      },
      {
        key: "indentSize",
        label: "Indentation Spaces",
        type: "number",
        default: 2,
        min: 2,
        max: 8,
        step: 2
      }
    ],
    examples: [
      { title: "Unformatted HTML", input: "<div><h1>Hello</h1><p>Paragraph</p></div>", options: { mode: "pretty", indentSize: 2 } }
    ],
    faqs: [
      { question: "Does it validate markup?", answer: "Yes. It checks for matching tags and balanced structures, alerting you to mismatched markup nodes." }
    ],
    relatedTools: ["js-beautifier", "sql-formatter"]
  },
  "ip-lookup": {
    slug: "ip-lookup",
    title: "IP Address Lookup",
    description: "Identify location coordinates, ISP, ASN, proxy status, VPN nodes, and hosting environments of any IP address.",
    icon: "Globe",
    category: "Network",
    supportedInput: "ip",
    supportedOutput: "ip",
    options: [],
    examples: [
      { title: "Google public DNS IPv4 lookup", input: "8.8.8.8" }
    ],
    faqs: [
      { question: "How does it detect VPNs or Proxies?", answer: "The server action queries a premium threat-intelligence DB resolving blocklist records, commercial ranges, and node tags." }
    ],
    relatedTools: ["dns-lookup", "subnet-calculator"]
  },
  "subnet-calculator": {
    slug: "subnet-calculator",
    title: "IP Subnet Calculator",
    description: "Calculate network structures, broadcast ranges, CIDR subnets, host capacity, and wildcard masks.",
    icon: "Binary",
    category: "Utilities",
    supportedInput: "subnet",
    supportedOutput: "subnet",
    options: [],
    examples: [
      { title: "Standard Local Area network", input: "192.168.1.0/24" }
    ],
    faqs: [
      { question: "Does it support IPv6?", answer: "Yes, it fully supports subnet calculations for both IPv4 and IPv6 addresses." }
    ],
    relatedTools: ["ip-lookup"]
  },
  "js-beautifier": {
    slug: "js-beautifier",
    title: "JavaScript Beautifier & Minifier",
    description: "Prettify, format, validate, and compress JavaScript and JSON script templates.",
    icon: "FileCode",
    category: "Formatters",
    supportedInput: "text",
    supportedOutput: "text",
    options: [
      {
        key: "mode",
        label: "Operation Mode",
        type: "select",
        default: "pretty",
        options: [
          { value: "pretty", label: "Beautify" },
          { value: "minify", label: "Minify" }
        ]
      },
      {
        key: "indentSize",
        label: "Indentation Spaces",
        type: "number",
        default: 2,
        min: 2,
        max: 8,
        step: 2
      }
    ],
    examples: [
      { title: "Minified JS script", input: "function greet(name){console.log('Hello '+name);}", options: { mode: "pretty", indentSize: 2 } }
    ],
    faqs: [
      { question: "Does this evaluate code security?", answer: "No. This tool parses syntax trees to format and clean visual layout structures locally." }
    ],
    relatedTools: ["html-formatter", "sql-formatter"]
  },
  "json-compare": {
    slug: "json-compare",
    title: "JSON Compare & Diff",
    description: "Compare two JSON documents side-by-side or inline, highlighting added, deleted, and modified fields.",
    icon: "Columns",
    category: "Utilities",
    supportedInput: "compare",
    supportedOutput: "diff",
    options: [
      { key: "ignoreOrder", label: "Ignore Keys Sorting", type: "boolean", default: true },
      { key: "ignoreWhitespace", label: "Ignore Whitespace", type: "boolean", default: true },
      { key: "ignoreCase", label: "Ignore Case Differences", type: "boolean", default: false }
    ],
    examples: [
      {
        title: "Standard JSON Compare",
        input: {
          original: '{\n  "name": "UTool",\n  "status": "live",\n  "version": 1.0\n}',
          modified: '{\n  "version": 1.1,\n  "name": "utool",\n  "status": "live",\n  "author": "Antigravity"\n}'
        },
        options: { ignoreOrder: true, ignoreWhitespace: true, ignoreCase: false }
      }
    ],
    faqs: [
      { question: "What is Key Sorting?", answer: "Sorting balances keys alphabetically in both payloads before comparing, highlighting structural content shifts rather than key placement orders." }
    ],
    relatedTools: ["json-validator"]
  },
  "json-to-xml": {
    slug: "json-to-xml",
    title: "JSON to XML Converter",
    description: "Convert JSON structures into clean, pretty formatted or minified XML payloads.",
    icon: "RefreshCw",
    category: "Converters",
    supportedInput: "text",
    supportedOutput: "xml",
    options: [
      { key: "rootName", label: "Root Tag Name", type: "text", default: "root" },
      { key: "pretty", label: "Pretty Print XML", type: "boolean", default: true },
      { key: "indentSize", label: "Indentation Spaces", type: "number", default: 2, min: 2, max: 8, step: 2 }
    ],
    examples: [
      { title: "Standard JSON data payload", input: '{\n  "app": "UTool",\n  "active": true,\n  "modules": ["PDF", "Developer"]\n}' }
    ],
    faqs: [],
    relatedTools: ["json-to-yaml", "json-validator"]
  },
  "json-to-yaml": {
    slug: "json-to-yaml",
    title: "JSON to YAML Converter",
    description: "Convert JSON key-value configurations into YAML markup format.",
    icon: "RefreshCw",
    category: "Converters",
    supportedInput: "text",
    supportedOutput: "yaml",
    options: [
      { key: "indentSize", label: "YAML Indent Spaces", type: "number", default: 2, min: 2, max: 4, step: 2 }
    ],
    examples: [
      { title: "JSON config to YAML conversion", input: '{\n  "name": "App Config",\n  "server": {\n    "port": 3000,\n    "host": "localhost"\n  }\n}' }
    ],
    faqs: [],
    relatedTools: ["json-to-xml", "json-validator"]
  },
  "json-validator": {
    slug: "json-validator",
    title: "JSON Validator & Parser",
    description: "Analyze JSON syntax, identify line and column errors, and browse interactive trees.",
    icon: "SearchCode",
    category: "Validators",
    supportedInput: "json",
    supportedOutput: "json",
    options: [
      { key: "autoFormat", label: "Auto-Format Valid JSON", type: "boolean", default: true }
    ],
    examples: [
      { title: "Invalid JSON Example", input: '{\n  name: "unquoted keys",\n  "missingComma": true\n  "version": 1\n}' }
    ],
    faqs: [
      { question: "What does the validator check?", answer: "It checks JSON schemas for duplicate keys, missing quotes, dangling commas, and bracket balancing, mapping precise line numbers." }
    ],
    relatedTools: ["json-compare"]
  },
  "jwt-decoder": {
    slug: "jwt-decoder",
    title: "JWT Decoder",
    description: "Extract header parameters, claims payloads, and signature algorithms of JSON Web Tokens locally.",
    icon: "ShieldQuestion",
    category: "Parsers",
    supportedInput: "jwt",
    supportedOutput: "json",
    options: [],
    examples: [
      { title: "Sample HMAC token", input: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c" }
    ],
    faqs: [
      { question: "Are my signing keys secure?", answer: "Yes, decoding runs completely client-side in browser memory. No credentials or hashes are dispatched online." }
    ],
    relatedTools: ["jwt-generator"]
  },
  "jwt-generator": {
    slug: "jwt-generator",
    title: "JWT Generator",
    description: "Construct custom signed JSON Web Tokens using HS256, HS384, or HS512.",
    icon: "Key",
    category: "Generators",
    supportedInput: "text",
    supportedOutput: "text",
    options: [
      {
        key: "algorithm",
        label: "Signature Algorithm",
        type: "select",
        default: "HS256",
        options: [
          { value: "HS256", label: "HS256 (HMAC-SHA256)" },
          { value: "HS384", label: "HS384 (HMAC-SHA384)" },
          { value: "HS512", label: "HS512 (HMAC-SHA512)" }
        ]
      },
      { key: "secret", label: "Signature Secret Key", type: "text", default: "super-secret-key-12345" },
      { key: "claims", label: "Claims payload", type: "claims", default: {} }
    ],
    examples: [],
    faqs: [],
    relatedTools: ["jwt-decoder"]
  },
  "sql-formatter": {
    slug: "sql-formatter",
    title: "SQL Query Formatter",
    description: "Format, uppercase, beautify, and minify SQL statements for MySQL, Postgres, Oracle, SQLite, and SQL Server.",
    icon: "Database",
    category: "Formatters",
    supportedInput: "text",
    supportedOutput: "text",
    options: [
      {
        key: "dialect",
        label: "SQL Dialect",
        type: "select",
        default: "postgresql",
        options: [
          { value: "mysql", label: "MySQL" },
          { value: "postgresql", label: "PostgreSQL" },
          { value: "sqlite", label: "SQLite" },
          { value: "oracle", label: "Oracle SQL" },
          { value: "sqlserver", label: "SQL Server (TSQL)" }
        ]
      },
      {
        key: "mode",
        label: "Operation Mode",
        type: "select",
        default: "pretty",
        options: [
          { value: "pretty", label: "Beautify" },
          { value: "minify", label: "Minify" }
        ]
      },
      { key: "uppercaseKeywords", label: "Uppercase SQL Keywords", type: "boolean", default: true },
      { key: "indentSize", label: "Indent Spaces", type: "number", default: 2, min: 2, max: 8, step: 2 }
    ],
    examples: [
      { title: "Messy SELECT Query", input: "select id,name,email from users join orders on users.id=orders.user_id where status='active' group by id limit 10", options: { dialect: "postgresql", mode: "pretty", uppercaseKeywords: true, indentSize: 2 } }
    ],
    faqs: [],
    relatedTools: ["js-beautifier", "html-formatter"]
  }
};

export function getDeveloperToolConfig(slug: string): DeveloperToolConfig {
  const config = DEVELOPER_TOOLS_REGISTRY[slug];
  if (!config) {
    throw new Error(`Developer tool configuration not found for slug: ${slug}`);
  }
  return config;
}
