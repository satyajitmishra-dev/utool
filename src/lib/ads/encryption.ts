import crypto from "crypto";

export interface EncryptedSecret {
  v: 1;
  alg: "aes-256-gcm";
  iv: string; // base64
  authTag: string; // base64
  ciphertext: string; // base64
}

const ENV_KEY_NAME = "AD_SECRETS_ENCRYPTION_KEY";

/**
 * Loads the 32-byte AES-256-GCM key from server-only env var AD_SECRETS_ENCRYPTION_KEY.
 * Accepts either 64 hex characters or base64 encoding of 32 bytes.
 * Never falls back to an insecure hardcoded key.
 */
function getEncryptionKeyBuffer(): Buffer | null {
  const raw = process.env[ENV_KEY_NAME]?.trim();
  if (!raw) return null;

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }

  try {
    const buf = Buffer.from(raw, "base64");
    if (buf.length === 32) {
      return buf;
    }
  } catch {
    return null;
  }

  return null;
}

export function isEncryptionConfigured(): boolean {
  return getEncryptionKeyBuffer() !== null;
}

export function getEncryptionSetupMessage(): string {
  return `Server environment variable ${ENV_KEY_NAME} is missing or invalid (requires a 32-byte base64 string or 64-character hex string). Credential encryption at rest is disabled until configured.`;
}

export function encryptSecret(plaintext: string): EncryptedSecret {
  const key = getEncryptionKeyBuffer();
  if (!key) {
    throw new Error(getEncryptionSetupMessage());
  }

  const trimmed = plaintext.trim();
  if (!trimmed) {
    throw new Error("Cannot encrypt an empty secret.");
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(trimmed, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    v: 1,
    alg: "aes-256-gcm",
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
}

export function decryptSecret(payload: EncryptedSecret): string {
  const key = getEncryptionKeyBuffer();
  if (!key) {
    throw new Error(getEncryptionSetupMessage());
  }
  if (!payload || payload.alg !== "aes-256-gcm" || !payload.iv || !payload.authTag || !payload.ciphertext) {
    throw new Error("Invalid encrypted secret payload.");
  }

  const iv = Buffer.from(payload.iv, "base64");
  const authTag = Buffer.from(payload.authTag, "base64");
  const ciphertext = Buffer.from(payload.ciphertext, "base64");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

export function maskSecret(plaintext: string): string {
  const trimmed = plaintext.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 4) return "••••";
  return `••••••••${trimmed.slice(-4)}`;
}
