// src/lib/developer/workers/checksum.worker.ts

import { CRC32, CRC64, MD5, SHA1, SHA256, SHA512 } from "../crypto";

self.onmessage = async (e: MessageEvent) => {
  const { file, algorithm, uppercase } = e.data;

  try {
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
        throw new Error(`Unsupported algorithm: ${algorithm}`);
    }

    const chunkSize = 10 * 1024 * 1024; // 10MB chunks
    const totalSize = file.size;
    let offset = 0;
    const startTime = performance.now();

    while (offset < totalSize) {
      const slice = file.slice(offset, offset + chunkSize);
      
      // Read slice as ArrayBuffer
      const chunkBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(reader.error || new Error("Failed to read slice."));
        reader.readAsArrayBuffer(slice);
      });

      hasher.update(new Uint8Array(chunkBuffer));
      offset += chunkSize;

      const progress = Math.min(100, Math.round((offset / totalSize) * 100));
      self.postMessage({ type: "progress", progress });
    }

    const hash = hasher.finalize();
    const formattedHash = uppercase ? hash.toUpperCase() : hash.toLowerCase();
    const timeMs = Math.round(performance.now() - startTime);

    self.postMessage({ type: "success", hash: formattedHash, timeMs });
  } catch (err: any) {
    self.postMessage({ type: "error", error: err.message || "An error occurred during hashing." });
  }
};
