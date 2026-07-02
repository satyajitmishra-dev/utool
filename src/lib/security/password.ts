// src/lib/security/password.ts

import { validatePassword } from "./validators";

export interface PasswordAnalysis {
  entropy: number;
  strength: "Very Weak" | "Weak" | "Fair" | "Strong" | "Very Strong" | "Excellent";
  crackTimes: {
    online: string; // 100 attempts / sec
    offline: string; // 100 billion / sec
    gpu: string; // 10 trillion / sec
  };
  checks: {
    length: number;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
    hasKeyboardPattern: boolean;
    hasSequence: boolean;
    hasRepeated: boolean;
    isCommon: boolean;
    personalInfoDetected: boolean;
  };
  suggestions: string[];
}

// 100 Common Passwords dictionary
const COMMON_PASSWORDS = new Set([
  "123456", "password", "123456789", "12345", "12345678", "qwerty", "1234567", "111111", 
  "123123", "admin", "letmein", "uncut12", "trustme", "welcome", "iloveyou", "password123",
  "monkey", "login", "hunter2", "shadow", "abc123", "security", "football", "dragon"
]);

// Diceware Wordlist (subset of 120 words for passphrase generator)
const DICEWARE_WORDLIST = [
  "actor", "apple", "alarm", "badge", "bacon", "beach", "brick", "cabin", "camel", "candy", 
  "check", "chief", "clock", "clown", "coast", "cream", "dance", "dream", "eagle", "earth", 
  "elbow", "empty", "extra", "fancy", "fiber", "field", "flame", "flute", "forest", "frost", 
  "fruit", "giant", "glass", "glove", "grape", "green", "happy", "heart", "honey", "house", 
  "irony", "island", "jacket", "jelly", "juice", "lemon", "light", "lunch", "magic", "mango", 
  "melon", "metal", "model", "money", "motor", "mouse", "music", "night", "noise", "ocean", 
  "onion", "orange", "paper", "patch", "peach", "pearl", "phone", "piano", "pilot", "pizza", 
  "plant", "plate", "pocket", "prize", "queen", "quiet", "radio", "river", "robot", "rocket", 
  "salad", "scale", "scarf", "scene", "shark", "sheet", "shell", "shirt", "shoe", "silent", 
  "silver", "skate", "smile", "smoke", "snake", "solar", "sound", "space", "spoon", "sport", 
  "stage", "star", "stone", "straw", "sugar", "sunny", "sweet", "table", "tiger", "toast", 
  "train", "truth", "uncle", "valve", "voice", "water", "wheel", "wind", "world", "zebra"
];

// Helper: Leetspeak translator
function translateLeetspeak(input: string): string {
  const leetMap: Record<string, string> = {
    "4": "a", "@": "a", "3": "e", "1": "i", "!": "i", "0": "o", "5": "s", "$": "s", "7": "t", "+": "t", "8": "b"
  };
  return input.toLowerCase().split("").map(char => leetMap[char] || char).join("");
}

// Helper: Check keyboard row patterns (e.g., qwerty, asdf)
function checkKeyboardPatterns(password: string): boolean {
  const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];
  const lower = password.toLowerCase();
  for (const row of rows) {
    for (let i = 0; i <= row.length - 4; i++) {
      const pattern = row.substring(i, i + 4);
      if (lower.includes(pattern)) return true;
    }
  }
  return false;
}

// Helper: Check sequential letters or numbers (e.g., abc, 123)
function checkSequences(password: string): boolean {
  const lower = password.toLowerCase();
  for (let i = 0; i < lower.length - 3; i++) {
    const code1 = lower.charCodeAt(i);
    const code2 = lower.charCodeAt(i + 1);
    const code3 = lower.charCodeAt(i + 2);
    
    // Check increasing (+1) or decreasing (-1) sequences
    if (code2 === code1 + 1 && code3 === code2 + 1) return true;
    if (code2 === code1 - 1 && code3 === code2 - 1) return true;
  }
  return false;
}

// Helper: Check repeated characters (e.g. aaaa, 1111)
function checkRepeats(password: string): boolean {
  for (let i = 0; i < password.length - 3; i++) {
    if (
      password[i] === password[i + 1] &&
      password[i] === password[i + 2] &&
      password[i] === password[i + 3]
    ) {
      return true;
    }
  }
  return false;
}

// Helper: Format crack duration
function formatCrackTime(seconds: number): string {
  if (seconds < 1) return "Instant";
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  const minutes = seconds / 60;
  if (minutes < 60) return `${Math.round(minutes)} minutes`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} hours`;
  const days = hours / 24;
  if (days < 365) return `${Math.round(days)} days`;
  const years = days / 365;
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1000000) return `${Math.round(years / 1000)}k years`;
  if (years < 1000000000) return `${Math.round(years / 1000000)}M years`;
  return "Centuries / Forever";
}

// Analyze Password Strength
export function analyzePassword(password: string): PasswordAnalysis {
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  
  // Calculate Character Pool Size
  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasNumber) poolSize += 10;
  if (hasSymbol) poolSize += 33;
  
  if (poolSize === 0) poolSize = 1;

  // Shannon Entropy: E = L * log2(R)
  const entropy = Math.round(password.length * (Math.log(poolSize) / Math.log(2)));

  // Crack Times Calculations
  // Brute force estimates
  const totalCombinations = Math.pow(poolSize, password.length);
  
  const crackTimes = {
    online: formatCrackTime(totalCombinations / 100), // 100 guesses/sec
    offline: formatCrackTime(totalCombinations / 100000000000), // 100 billion guesses/sec
    gpu: formatCrackTime(totalCombinations / 10000000000000) // 10 trillion guesses/sec
  };

  // Keyboard and Sequence checks
  const hasKeyboardPattern = checkKeyboardPatterns(password);
  const hasSequence = checkSequences(password);
  const hasRepeated = checkRepeats(password);
  
  // Leet check for common passwords list
  const cleanPass = password.toLowerCase().trim();
  const leetTranslated = translateLeetspeak(cleanPass);
  const isCommon = COMMON_PASSWORDS.has(cleanPass) || COMMON_PASSWORDS.has(leetTranslated);

  // Email and date checks (personal info signals)
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(password);
  const containsDate = /(19|20)\d\d/.test(password);
  const personalInfoDetected = isEmail || containsDate;

  // Determine Strength Levels
  let strength: PasswordAnalysis["strength"] = "Very Weak";
  if (entropy >= 25 && entropy < 45) strength = "Weak";
  else if (entropy >= 45 && entropy < 60) strength = "Fair";
  else if (entropy >= 60 && entropy < 80) strength = "Strong";
  else if (entropy >= 80 && entropy < 100) strength = "Very Strong";
  else if (entropy >= 100) strength = "Excellent";

  // Override strength if common password
  if (isCommon) {
    strength = "Very Weak";
  }

  // Compile constructive suggestions
  const suggestions: string[] = [];
  if (password.length < 10) suggestions.push("Increase length to at least 12 characters.");
  if (!hasUpper) suggestions.push("Add uppercase letters (A-Z).");
  if (!hasLower) suggestions.push("Add lowercase letters (a-z).");
  if (!hasNumber) suggestions.push("Add digits (0-9).");
  if (!hasSymbol) suggestions.push("Add symbols (e.g. !, @, #, $, %).");
  if (hasKeyboardPattern) suggestions.push("Avoid continuous keyboard row patterns (e.g. 'qwerty').");
  if (hasSequence) suggestions.push("Avoid alphabetical or numeric sequences (e.g. '1234', 'abcd').");
  if (hasRepeated) suggestions.push("Avoid repeating identical characters consecutively.");
  if (isCommon) suggestions.push("This is a widely used, compromised password. Choose another.");
  if (personalInfoDetected) suggestions.push("Remove email or birth years from password.");

  if (suggestions.length === 0) {
    suggestions.push("Excellent password! Keep it secure.");
  }

  return {
    entropy,
    strength,
    crackTimes,
    checks: {
      length: password.length,
      hasUpper,
      hasLower,
      hasNumber,
      hasSymbol,
      hasKeyboardPattern,
      hasSequence,
      hasRepeated,
      isCommon,
      personalInfoDetected
    },
    suggestions
  };
}

export interface GeneratorOptions {
  length: number;
  includeUpper: boolean;
  includeLower: boolean;
  includeNumbers: boolean;
  includeSymbols: boolean;
  excludeSimilar: boolean; // i, l, 1, L, o, 0, O
  excludeAmbiguous: boolean; // { } [ ] ( ) / \ ' " ` ~ , ; : . < >
  passphraseWordsCount?: number; // Diceware words count
}

// Generate Secure Random Password
export function generatePassword(options: GeneratorOptions): string {
  // Passphrase / Diceware mode
  if (options.passphraseWordsCount && options.passphraseWordsCount > 0) {
    const words: string[] = [];
    const pool = new Uint32Array(options.passphraseWordsCount);
    window.crypto.getRandomValues(pool);
    for (let i = 0; i < options.passphraseWordsCount; i++) {
      const idx = pool[i] % DICEWARE_WORDLIST.length;
      words.push(DICEWARE_WORDLIST[idx]);
    }
    return words.join("-");
  }

  let chars = "";
  if (options.includeLower) chars += "abcdefghijklmnopqrstuvwxyz";
  if (options.includeUpper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if (options.includeNumbers) chars += "0123456789";
  if (options.includeSymbols) chars += "!@#$%^&*()_+-=[]{}|;:',./<>?";

  // Similar filter
  if (options.excludeSimilar) {
    chars = chars.replace(/[il1Lo0O]/g, "");
  }

  // Ambiguous filter
  if (options.excludeAmbiguous) {
    chars = chars.replace(/[\{\}\[\]\(\)\/\\\'\"\`\~\,\;\:\.\<\>]/g, "");
  }

  if (chars.length === 0) {
    chars = "abcdefghijklmnopqrstuvwxyz";
  }

  const length = Math.min(Math.max(options.length, 6), 128);
  const randomArray = new Uint32Array(length);
  window.crypto.getRandomValues(randomArray);

  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[randomArray[i] % chars.length];
  }

  return result;
}
