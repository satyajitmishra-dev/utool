// src/lib/security/hash.ts

// Helper: Convert ArrayBuffer to Hex String
export function bufferToHex(buffer: ArrayBuffer, uppercase = false): string {
  const hashArray = Array.from(new Uint8Array(buffer));
  const hex = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  return uppercase ? hex.toUpperCase() : hex;
}

// Helper: Convert ArrayBuffer to Base64
export function bufferToBase64(buffer: ArrayBuffer): string {
  const binary = String.fromCharCode(...new Uint8Array(buffer));
  return btoa(binary);
}

export interface HashProgressCallback {
  (percentage: number): void;
}

// Hash Text with SHA-512 using Web Crypto API
export async function hashTextSha512(
  text: string,
  outputFormat: "hex" | "base64" = "hex",
  uppercase = false
): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await window.crypto.subtle.digest("SHA-512", data);
  
  if (outputFormat === "base64") {
    return bufferToBase64(hashBuffer);
  }
  return bufferToHex(hashBuffer, uppercase);
}

// Hash Local File with progress reporting
export async function hashFileSha512(
  file: File,
  onProgress?: HashProgressCallback,
  outputFormat: "hex" | "base64" = "hex",
  uppercase = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };
    
    reader.onerror = () => {
      reject(new Error("File reading failed."));
    };
    
    reader.onload = async () => {
      try {
        const buffer = reader.result as ArrayBuffer;
        if (onProgress) onProgress(100); // completed load
        
        const hashBuffer = await window.crypto.subtle.digest("SHA-512", buffer);
        
        let result: string;
        if (outputFormat === "base64") {
          result = bufferToBase64(hashBuffer);
        } else {
          result = bufferToHex(hashBuffer, uppercase);
        }
        resolve(result);
      } catch (err: any) {
        reject(new Error(`Crypto Error: ${err.message || "Subtle digest failed."}`));
      }
    };
    
    reader.readAsArrayBuffer(file);
  });
}
