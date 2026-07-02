// src/lib/security/engine.ts

import { getSecurityToolConfig, SecurityToolConfig } from "./registry";
import { analyzePassword, generatePassword, PasswordAnalysis, GeneratorOptions } from "./password";
import { decodeJwt, verifyJwtSignature, DecodedJwt } from "./jwt";
import { encodeHtmlEntities, decodeHtmlEntities, EncodeOptions } from "./html";
import { hashTextSha512, hashFileSha512 } from "./hash";
import { hashPasswordBcrypt, generateBcryptSalt, BcryptResult } from "./bcrypt";

export class SecurityEngine {
  // Static parsers mapping slugs
  
  static getToolConfig(slug: string): SecurityToolConfig {
    return getSecurityToolConfig(slug);
  }

  static analyzePassword(password: string): PasswordAnalysis {
    return analyzePassword(password);
  }

  static generatePassword(options: GeneratorOptions): string {
    return generatePassword(options);
  }

  static decodeJwt(token: string): DecodedJwt | null {
    return decodeJwt(token);
  }

  static async verifyJwtSignature(token: string, secret: string) {
    return verifyJwtSignature(token, secret);
  }

  static encodeHtml(text: string, options: EncodeOptions): string {
    return encodeHtmlEntities(text, options);
  }

  static decodeHtml(text: string): string {
    return decodeHtmlEntities(text);
  }

  static async hashTextSha512(text: string, outputFormat: "hex" | "base64" = "hex", uppercase = false): Promise<string> {
    return hashTextSha512(text, outputFormat, uppercase);
  }

  static async hashFileSha512(file: File, onProgress?: (pct: number) => void, outputFormat: "hex" | "base64" = "hex", uppercase = false): Promise<string> {
    return hashFileSha512(file, onProgress, outputFormat, uppercase);
  }

  static async hashBcrypt(password: string, salt: string, onProgress?: (pct: number) => void): Promise<BcryptResult> {
    return hashPasswordBcrypt(password, salt, onProgress);
  }

  static generateSalt(rounds?: number): string {
    return generateBcryptSalt(rounds);
  }
}
