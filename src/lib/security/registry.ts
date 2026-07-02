// src/lib/security/registry.ts

export interface SecurityToolConfig {
  slug: string;
  name: string;
  description: string;
  formula: string;
  complexity: {
    time: string;
    space: string;
  };
  faqs: Array<{ question: string; answer: string }>;
  examples: Array<{ title: string; description: string; input: string }>;
}

export const SECURITY_TOOLS_REGISTRY: Record<string, SecurityToolConfig> = {
  "password-strength": {
    slug: "password-strength",
    name: "Password Strength Evaluator",
    description: "Evaluate password strength, calculate Shannon entropy, and simulate dictionary and brute-force crack times locally.",
    formula: "Shannon Entropy E = L * log2(R), where L is the length of the password and R is the size of the character pool selected (casing, digits, symbols). Crack times are estimated using standard server hardware rates.",
    complexity: {
      time: "O(N) where N is password length.",
      space: "O(1) auxiliary space."
    },
    faqs: [
      { question: "What is password entropy?", answer: "Entropy is a mathematical measure of a password's randomness and resistance to guessing attacks, calculated in bits. Higher bits represent exponential complexity." },
      { question: "Does my password get sent to a server?", answer: "No. All password checks, keyboard patterns, and dictionary checks are computed entirely inside your browser's memory. No network calls are made." }
    ],
    examples: [
      { title: "Weak Password", description: "A simple sequential word combination.", input: "password123" },
      { title: "Strong Password", description: "High-entropy random symbols, numbers, and casing.", input: "K#9xP!2wQ$8zM" }
    ]
  },
  "jwt-parser": {
    slug: "jwt-parser",
    name: "JWT Claims Parser & Decoder",
    description: "Decode JSON Web Tokens (JWT) locally to view header parameters, claim payloads, and signature algorithms.",
    formula: "JWT strings consist of three base64url-encoded parts separated by dots: Header, Payload, and Signature. Decoding converts base64url back to raw UTF-8 JSON representations.",
    complexity: {
      time: "O(N) where N is JWT length.",
      space: "O(N) to store decoded JSON structures."
    },
    faqs: [
      { question: "What is a JWT?", answer: "JSON Web Token is an open standard (RFC 7519) that defines a compact, self-contained way for securely transmitting information as a JSON object." },
      { question: "Is my signature verified locally?", answer: "Yes. Signature parsing checks for valid hashing structures. You can optionally supply your secret key or public key to verify signatures locally." }
    ],
    examples: [
      { title: "Sample HMAC JWT", description: "Standard HS256 encoded claim payload.", input: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c" }
    ]
  },
  "html-escape": {
    slug: "html-escape",
    name: "HTML Entity Encoder",
    description: "Escape HTML special tags, reserve characters, and Unicode characters to secure web inputs against cross-site scripting (XSS).",
    formula: "Replaces special characters with their corresponding named entities (e.g. '<' to '&lt;') or numeric decimal/hex values.",
    complexity: {
      time: "O(N) where N is character count.",
      space: "O(N) output string."
    },
    faqs: [
      { question: "Why should I encode HTML entities?", answer: "Encoding tags ensures the browser interprets characters as raw text rather than executable markup, preventing malicious script injections." }
    ],
    examples: [
      { title: "XSS Vulnerability script", description: "Standard javascript injection tag.", input: "<script>alert('Vulnerable!')</script>" }
    ]
  },
  "html-unescape": {
    slug: "html-unescape",
    name: "HTML Entity Decoder",
    description: "Decode HTML named, numeric, and hex entity symbols back to raw text characters.",
    formula: "Matches entity patterns (like '&amp;', '&#38;', '&#x26;') and replaces them with their matching Unicode characters.",
    complexity: {
      time: "O(N) where N is character count.",
      space: "O(N) output string."
    },
    faqs: [
      { question: "What is an HTML entity?", answer: "An HTML entity is a string starting with an ampersand (&) and ending with a semicolon (;) used to display reserved HTML characters or invisible symbols." }
    ],
    examples: [
      { title: "Encoded tags example", description: "Encoded script snippet.", input: "&lt;div class=&quot;container&quot;&gt;Hello &amp; Welcome!&lt;/div&gt;" }
    ]
  },
  "hash-sha512": {
    slug: "hash-sha512",
    name: "SHA-512 Hash Generator",
    description: "Generate cryptographically secure 512-bit SHA checksums for text inputs or local files using Web Crypto APIs.",
    formula: "Uses the SHA-512 secure hash algorithm, performing 80 rounds of logical functions, additions, and rotations on 1024-bit blocks of data.",
    complexity: {
      time: "O(M) linear time where M is byte length.",
      space: "O(1) auxiliary space (uses streaming buffers)."
    },
    faqs: [
      { question: "Is SHA-512 reversible?", answer: "No. SHA-512 is a one-way cryptographic hash function designed to be impossible to reverse or decode back to the original input." },
      { question: "Can I hash large files?", answer: "Yes. Files are read as array buffers locally, avoiding memory bloat and server upload timeouts." }
    ],
    examples: [
      { title: "Simple word", description: "Standard lowercase string.", input: "utool" }
    ]
  },
  "bcrypt-generator": {
    slug: "bcrypt-generator",
    name: "Bcrypt Hash Generator",
    description: "Generate salted Bcrypt passwords hash keys for security testing in background threads using Web Workers.",
    formula: "Uses the Eksblowfish setup key derivation, expanding cost factor rounds (2^R) systematically to resist brute-force hardware optimizations.",
    complexity: {
      time: "O(2^R) exponential time where R is the cost round factor.",
      space: "O(1) auxiliary space."
    },
    faqs: [
      { question: "Why is Bcrypt slow?", answer: "Bcrypt is intentionally slow by design. It uses a variable work factor (rounds) to increase compute requirements, protecting against fast GPU-based cracking rigs." },
      { question: "Why does it use a Web Worker?", answer: "Because Bcrypt is computationally expensive, running it on the main thread would freeze the browser UI. Web Workers execute it in a separate thread." }
    ],
    examples: [
      { title: "Standard Salted Password", description: "Bcrypt hash at cost factor 10.", input: "super-secure-key" }
    ]
  }
};

export function getSecurityToolConfig(slug: string): SecurityToolConfig {
  const normSlug = slug.toLowerCase();
  return SECURITY_TOOLS_REGISTRY[normSlug] || {
    slug: normSlug,
    name: "Security Utility",
    description: "Enterprise security and cryptographic workspace.",
    formula: "Standard client-side cryptographic functions.",
    complexity: { time: "O(N)", space: "O(N)" },
    faqs: [],
    examples: []
  };
}
