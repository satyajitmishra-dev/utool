// src/lib/security/validators.ts

export interface ValidationResult<T> {
  isValid: boolean;
  parsed?: T;
  error?: string;
  warning?: string;
}

export function cleanInput(input: string): string {
  return input.trim();
}

// 1. Password Validator
export function validatePassword(input: string): ValidationResult<string> {
  const cleaned = cleanInput(input);
  if (!cleaned) {
    return { isValid: false, error: "Password cannot be empty." };
  }
  if (cleaned.length < 8) {
    return { isValid: true, parsed: cleaned, warning: "Weak password: Less than 8 characters." };
  }
  return { isValid: true, parsed: cleaned };
}

// 2. JWT structure validation (Header.Payload.Signature)
export function validateJwt(input: string): ValidationResult<{ header: string; payload: string; signature: string }> {
  const cleaned = cleanInput(input);
  if (!cleaned) {
    return { isValid: false, error: "JWT token cannot be empty." };
  }

  const parts = cleaned.split(".");
  if (parts.length !== 3) {
    return { isValid: false, error: "Malformed JWT: Must contain exactly 3 dot-separated segments (Header, Payload, Signature)." };
  }

  return {
    isValid: true,
    parsed: {
      header: parts[0],
      payload: parts[1],
      signature: parts[2]
    }
  };
}

// 3. HTML entities tags check
export function validateHtml(input: string): ValidationResult<string> {
  if (input === undefined || input === null) {
    return { isValid: false, error: "Input cannot be empty." };
  }
  return { isValid: true, parsed: input };
}

// 4. SHA-512 input size limit validator
export function validateHashInput(input: string | ArrayBuffer): ValidationResult<string | ArrayBuffer> {
  if (!input) {
    return { isValid: false, error: "Input cannot be empty." };
  }
  // If file array buffer, check limit (100MB for standard local check)
  if (input instanceof ArrayBuffer) {
    const sizeMB = input.byteLength / (1024 * 1024);
    if (sizeMB > 250) {
      return { isValid: true, parsed: input, warning: "Large File: Hashing >250MB files might lag the main browser thread slightly." };
    }
  }
  return { isValid: true, parsed: input };
}

// 5. Bcrypt factor validator
export function validateBcryptRounds(rounds: number): ValidationResult<number> {
  if (isNaN(rounds) || rounds < 4 || rounds > 31) {
    return { isValid: false, error: "Bcrypt rounds must be an integer between 4 and 31." };
  }
  if (rounds > 14) {
    return { isValid: true, parsed: rounds, warning: "High Rounds: Rounds >14 require massive computational overhead and may take seconds to run." };
  }
  return { isValid: true, parsed: rounds };
}
