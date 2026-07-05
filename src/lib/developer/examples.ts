// src/lib/developer/examples.ts

export interface DeveloperExample {
  title: string;
  input: any;
  options?: Record<string, any>;
}

export const DEVELOPER_EXAMPLES: Record<string, DeveloperExample[]> = {
  "base64-image-encoder": [],
  "checksum-calculator": [
    { title: "Standard String Hashing", input: "Utool Developer Suite - Secure & Fast", options: { algorithm: "SHA-256" } },
    { title: "MD5 Verification Hashing", input: "admin123", options: { algorithm: "MD5" } }
  ],
  "color-picker": [
    { title: "Royal Blue", input: "#2563EB" },
    { title: "Coral Pink", input: "#F43F5E" },
    { title: "Emerald Green", input: "#10B981" }
  ],
  "cron-builder": [],
  "cron-parser": [
    { title: "Every 5 Minutes (Unix)", input: "*/5 * * * *", options: { dialect: "unix" } },
    { title: "At 12:00 PM Daily (Quartz)", input: "0 0 12 * * ?", options: { dialect: "quartz" } },
    { title: "Every weekday at 6:30 AM", input: "30 6 * * 1-5", options: { dialect: "unix" } }
  ],
  "dns-lookup": [
    { title: "Google DNS Nameserver", input: "google.com" },
    { title: "GitHub Domain", input: "github.com" }
  ],
  "html-formatter": [
    {
      title: "Messy nested HTML markup",
      input: `<html><head><title>Test Page</title></head><body><div class="container"><h1>Headline</h1><p>Paragraph section.</p><br><input type="text" /></div></body></html>`,
      options: { mode: "pretty", indentSize: 2 }
    }
  ],
  "ip-lookup": [
    { title: "Google DNS IPv4", input: "8.8.8.8" },
    { title: "Cloudflare DNS IPv6", input: "2606:4700:4700::1111" }
  ],
  "subnet-calculator": [
    { title: "Standard C-Class Local Subnet", input: "192.168.1.0/24" },
    { title: "Large A-Class Network", input: "10.0.0.0/8" },
    { title: "IPv6 Global Unicast CIDR", input: "2001:db8::/32" }
  ],
  "js-beautifier": [
    {
      title: "Minified JS function",
      input: "var x=1;function calculate(val){if(val>10){return val*2;}else{return val+10;}}console.log(calculate(x));",
      options: { mode: "pretty", indentSize: 2 }
    }
  ],
  "json-compare": [
    {
      title: "Structural Object Diff",
      input: {
        original: '{\n  "title": "Developer Workspace",\n  "version": 1,\n  "settings": {\n    "wrap": true,\n    "theme": "dark"\n  },\n  "tags": ["offline", "secure"]\n}',
        modified: '{\n  "title": "Developer Workspace",\n  "version": 2,\n  "settings": {\n    "wrap": false,\n    "theme": "dark"\n  },\n  "tags": ["offline", "secure", "premium"],\n  "author": "Antigravity"\n}'
      },
      options: { ignoreOrder: true, ignoreWhitespace: true, ignoreCase: false }
    }
  ],
  "json-to-xml": [
    {
      title: "Config Object",
      input: '{\n  "app": "UTool Developer Suite",\n  "@status": "production",\n  "server": {\n    "@port": 8080,\n    "host": "127.0.0.1"\n  }\n}',
      options: { rootName: "configuration", pretty: true, indentSize: 2 }
    }
  ],
  "json-to-yaml": [
    {
      title: "Standard JSON Configuration",
      input: '{\n  "name": "developer-suite",\n  "private": true,\n  "dependencies": {\n    "next": "16.2.9",\n    "react": "19.2.4"\n  }\n}',
      options: { indentSize: 2 }
    }
  ],
  "json-validator": [
    {
      title: "Broken JSON with unquoted keys and trailing comma",
      input: '{\n  name: "UTool Suite",\n  "version": 1.0,\n  "features": [\n    "offline-first",\n    "speed",\n  ]\n}',
      options: { autoFormat: true }
    }
  ],
  "jwt-decoder": [
    {
      title: "HMAC Signed Sample Token",
      input: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1dG9vbF9kZXZlbG9wZXIiLCJuYW1lIjoiQW50aWdyYXZpdHkiLCJpYXQiOjE1MTYyMzkwMjIsImV4cCI6MTkwMDAwMDAwMH0.354rB8Q0F55Zf580a980753hsdjfhg"
    }
  ],
  "jwt-generator": [
    {
      title: "Standard Auth Claims Token",
      input: '{\n  "sub": "user_123456",\n  "name": "Jane Developer",\n  "role": "admin",\n  "iat": 1516239022\n}',
      options: { algorithm: "HS256", secret: "private-dev-passphrase-key" }
    }
  ],
  "sql-formatter": [
    {
      title: "Messy JOIN Database Query",
      input: "select u.id,u.name,o.order_total,o.purchase_date from users u inner join orders o on u.id=o.user_id where o.order_total>100 and u.status='active' order by o.order_total desc limit 5",
      options: { dialect: "postgresql", mode: "pretty", uppercaseKeywords: true, indentSize: 2 }
    }
  ]
};

export function getDeveloperExamples(slug: string): DeveloperExample[] {
  return DEVELOPER_EXAMPLES[slug] || [];
}
