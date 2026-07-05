// src/lib/developer/checksum.ts

import { CRC32, CRC64, MD5, SHA1, SHA256, SHA512 } from "./crypto";

// Synchronous/Asynchronous text hashing
export async function hashText(
  text: string,
  algorithm: string,
  uppercase = false
): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);

  let hasher: any;
  switch (algorithm) {
    case "CRC-32":
      hasher = new CRC32();
      break;
    case "CRC-64":
      hasher = new CRC64();
      break;
    case "MD5":
      hasher = new MD5();
      break;
    case "SHA-1":
      hasher = new SHA1();
      break;
    case "SHA-224":
      hasher = new SHA256(true);
      break;
    case "SHA-256":
      hasher = new SHA256(false);
      break;
    case "SHA-384":
      hasher = new SHA512(true);
      break;
    case "SHA-512":
      hasher = new SHA512(false);
      break;
    default:
      throw new Error(`Unsupported hash algorithm: ${algorithm}`);
  }

  hasher.update(data);
  const hash = hasher.finalize();
  return uppercase ? hash.toUpperCase() : hash.toLowerCase();
}

// Spawns Web Worker for large file hashing
export function createChecksumWorker(): Worker {
  return new Worker(new URL("./workers/checksum.worker.ts", import.meta.url));
}
