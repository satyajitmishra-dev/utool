// src/scripts/test-security-engine.ts

import { SecurityEngine } from "../lib/security/engine";

console.log("=== RUNNING SECURITY ENGINE TESTS ===");

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`[FAIL] ${message}`);
    process.exit(1);
  }
  console.log(`[PASS] ${message}`);
}

// 1. Password Evaluator Tests
const weakAnalysis = SecurityEngine.analyzePassword("123456");
assert(weakAnalysis.strength === "Very Weak", "Weak common password rated Very Weak");
assert(weakAnalysis.entropy <= 20, "Common numbers have low entropy");

const strongAnalysis = SecurityEngine.analyzePassword("P@$$w0rd!Secure99");
assert(strongAnalysis.entropy > 50, "Casing + symbols have high entropy");
assert(strongAnalysis.checks.hasUpper && strongAnalysis.checks.hasSymbol, "Detected uppercase & symbols");

// 2. HTML Entity Encoder/Decoder Tests
const originalHtml = "<div class='test'>Hello & Welcome!</div>";
const encodedHtml = SecurityEngine.encodeHtml(originalHtml, {
  mode: "reserved",
  format: "named"
});
assert(encodedHtml.includes("&lt;div") && encodedHtml.includes("&amp;"), "HTML Reserved characters encoded successfully");

const decodedHtml = SecurityEngine.decodeHtml(encodedHtml);
assert(decodedHtml === originalHtml, "HTML Decoded matches original HTML string");

// 3. JWT Claims Parser Tests
const sampleJwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
const jwtObj = SecurityEngine.decodeJwt(sampleJwt);
assert(jwtObj !== null, "JWT decoded successfully");
assert(jwtObj?.header.alg === "HS256", "Extracted alg header HS256");
assert(jwtObj?.payload.sub === "1234567890", "Extracted sub payload correctly");

// 4. Bcrypt Hashing Tests
const salt = SecurityEngine.generateSalt(8);
assert(salt.startsWith("$2a$08$"), "Salt generated with cost rounds 8");

console.log("=== ALL SECURITY ENGINE CORE TESTS PASSED! ===");
