// src/lib/developer/crypto.ts

// ==========================================
// 1. CRC-32 (Table-Driven)
// ==========================================
const crc32Table = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crc32Table[i] = c;
}

export class CRC32 {
  private crc = 0xFFFFFFFF;
  update(chunk: Uint8Array): void {
    for (let i = 0; i < chunk.length; i++) {
      this.crc = crc32Table[(this.crc ^ chunk[i]) & 0xFF] ^ (this.crc >>> 8);
    }
  }
  finalize(): string {
    const result = (this.crc ^ 0xFFFFFFFF) >>> 0;
    return result.toString(16).padStart(8, "0");
  }
}

// ==========================================
// 2. CRC-64 (BigInt Table-Driven, ECMA-182)
// ==========================================
const crc64Table = new BigUint64Array(256);
const POLY64 = BigInt("0x42F0E1EBA9EA3693");
for (let i = BigInt(0); i < BigInt(256); i++) {
  let crc = i;
  for (let j = 0; j < 8; j++) {
    if (crc & BigInt(1)) {
      crc = (crc >> BigInt(1)) ^ POLY64;
    } else {
      crc >>= BigInt(1);
    }
  }
  crc64Table[Number(i)] = crc;
}

export class CRC64 {
  private crc = BigInt("0xFFFFFFFFFFFFFFFF");
  update(chunk: Uint8Array): void {
    for (let i = 0; i < chunk.length; i++) {
      const idx = Number((this.crc ^ BigInt(chunk[i])) & BigInt(0xFF));
      this.crc = crc64Table[idx] ^ (this.crc >> BigInt(8));
    }
  }
  finalize(): string {
    const result = this.crc ^ BigInt("0xFFFFFFFFFFFFFFFF");
    return result.toString(16).padStart(16, "0");
  }
}

// ==========================================
// 3. MD5 (Incremental MD5)
// ==========================================
export class MD5 {
  private h0 = 0x67452301;
  private h1 = 0xefcdab89;
  private h2 = 0x98badcfe;
  private h3 = 0x10325476;
  private buffer = new Uint8Array(64);
  private bufferLen = 0;
  private totalLen = BigInt(0);

  update(chunk: Uint8Array): void {
    this.totalLen += BigInt(chunk.length);
    let offset = 0;
    while (offset < chunk.length) {
      const bytesToCopy = Math.min(chunk.length - offset, 64 - this.bufferLen);
      this.buffer.set(chunk.subarray(offset, offset + bytesToCopy), this.bufferLen);
      this.bufferLen += bytesToCopy;
      offset += bytesToCopy;

      if (this.bufferLen === 64) {
        this.processBlock(this.buffer);
        this.bufferLen = 0;
      }
    }
  }

  finalize(): string {
    const bitLen = this.totalLen * BigInt(8);
    const padding = new Uint8Array(128);
    padding[0] = 0x80;
    
    // Calculate padding size
    const padLen = (this.bufferLen < 56) ? (56 - this.bufferLen) : (120 - this.bufferLen);
    
    const finalBlock = new Uint8Array(this.bufferLen + padLen + 8);
    finalBlock.set(this.buffer.subarray(0, this.bufferLen), 0);
    finalBlock.set(padding.subarray(0, padLen), this.bufferLen);
    
    // Append bit length (64-bit Little Endian)
    const view = new DataView(finalBlock.buffer, finalBlock.byteOffset, finalBlock.byteLength);
    view.setUint32(finalBlock.length - 8, Number(bitLen & BigInt(0xFFFFFFFF)), true);
    view.setUint32(finalBlock.length - 4, Number(bitLen >> BigInt(32)), true);

    for (let i = 0; i < finalBlock.length; i += 64) {
      this.processBlock(finalBlock.subarray(i, i + 64));
    }

    const out = new Uint8Array(16);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, this.h0, true);
    outView.setUint32(4, this.h1, true);
    outView.setUint32(8, this.h2, true);
    outView.setUint32(12, this.h3, true);

    return Array.from(out).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  private processBlock(block: Uint8Array): void {
    const words = new Uint32Array(16);
    const view = new DataView(block.buffer, block.byteOffset, block.byteLength);
    for (let i = 0; i < 16; i++) {
      words[i] = view.getUint32(i * 4, true);
    }

    let a = this.h0, b = this.h1, c = this.h2, d = this.h3;

    const S1 = [7, 12, 17, 22], S2 = [5, 9, 14, 20], S3 = [4, 11, 16, 23], S4 = [6, 10, 15, 21];

    const F = (x: number, y: number, z: number) => (x & y) | (~x & z);
    const G = (x: number, y: number, z: number) => (x & z) | (y & ~z);
    const H = (x: number, y: number, z: number) => x ^ y ^ z;
    const I = (x: number, y: number, z: number) => y ^ (x | ~z);

    const rotl = (x: number, n: number) => (x << n) | (x >>> (32 - n));

    const step = (func: Function, aVal: number, bVal: number, cVal: number, dVal: number, x: number, s: number, ac: number) => {
      const temp = aVal + func(bVal, cVal, dVal) + x + ac;
      return bVal + rotl(temp, s);
    };

    // Round 1
    a = step(F, a, b, c, d, words[0], S1[0], 0xd76aa478);
    d = step(F, d, a, b, c, words[1], S1[1], 0xe8c7b756);
    c = step(F, c, d, a, b, words[2], S1[2], 0x242070db);
    b = step(F, b, c, d, a, words[3], S1[3], 0xc1bdceee);
    a = step(F, a, b, c, d, words[4], S1[0], 0xf57c0faf);
    d = step(F, d, a, b, c, words[5], S1[1], 0x4787c62a);
    c = step(F, c, d, a, b, words[6], S1[2], 0xa8304613);
    b = step(F, b, c, d, a, words[7], S1[3], 0xfd469501);
    a = step(F, a, b, c, d, words[8], S1[0], 0x698098d8);
    d = step(F, d, a, b, c, words[9], S1[1], 0x8b44f7af);
    c = step(F, c, d, a, b, words[10], S1[2], 0xffff5bb1);
    b = step(F, b, c, d, a, words[11], S1[3], 0x895cd7be);
    a = step(F, a, b, c, d, words[12], S1[0], 0x6b901122);
    d = step(F, d, a, b, c, words[13], S1[1], 0xfd987193);
    c = step(F, c, d, a, b, words[14], S1[2], 0xa679438e);
    b = step(F, b, c, d, a, words[15], S1[3], 0x49b40821);

    // Round 2
    a = step(G, a, b, c, d, words[1], S2[0], 0xf61e2562);
    d = step(G, d, a, b, c, words[6], S2[1], 0xc040b340);
    c = step(G, c, d, a, b, words[11], S2[2], 0x265e5a51);
    b = step(G, b, c, d, a, words[0], S2[3], 0xe9b6c7aa);
    a = step(G, a, b, c, d, words[5], S2[0], 0xd62f105d);
    d = step(G, d, a, b, c, words[10], S2[1], 0x02441453);
    c = step(G, c, d, a, b, words[15], S2[2], 0xd8a1e681);
    b = step(G, b, c, d, a, words[4], S2[3], 0xe7d3fbc8);
    a = step(G, a, b, c, d, words[9], S2[0], 0x21e1cde6);
    d = step(G, d, a, b, c, words[14], S2[1], 0xc33707d6);
    c = step(G, c, d, a, b, words[3], S2[2], 0xf4d50d87);
    b = step(G, b, c, d, a, words[8], S2[3], 0x455a14ed);
    a = step(G, a, b, c, d, words[13], S2[0], 0xa9e3e905);
    d = step(G, d, a, b, c, words[2], S2[1], 0xfcefa3f8);
    c = step(G, c, d, a, b, words[7], S2[2], 0x676f02d9);
    b = step(G, b, c, d, a, words[12], S2[3], 0x8d2a4c8a);

    // Round 3
    a = step(H, a, b, c, d, words[5], S3[0], 0xfffa3942);
    d = step(H, d, a, b, c, words[8], S3[1], 0x8771f681);
    c = step(H, c, d, a, b, words[11], S3[2], 0x6d9d6122);
    b = step(H, b, c, d, a, words[14], S3[3], 0xfde5380c);
    a = step(H, a, b, c, d, words[1], S3[0], 0xa4beea44);
    d = step(H, d, a, b, c, words[4], S3[1], 0x4bdecfa9);
    c = step(H, c, d, a, b, words[7], S3[2], 0xf6bb4b60);
    b = step(H, b, c, d, a, words[10], S3[3], 0xbebfbc70);
    a = step(H, a, b, c, d, words[13], S3[0], 0x289b7ec6);
    d = step(H, d, a, b, c, words[0], S3[1], 0xeaa127fa);
    c = step(H, c, d, a, b, words[3], S3[2], 0xd4ef3085);
    b = step(H, b, c, d, a, words[6], S3[3], 0x04881d05);
    a = step(H, a, b, c, d, words[9], S3[0], 0xd9d4d039);
    d = step(H, d, a, b, c, words[12], S3[1], 0xe6db99e5);
    c = step(H, c, d, a, b, words[15], S3[2], 0x1fa27cf8);
    b = step(H, b, c, d, a, words[2], S3[3], 0xc4ac5665);

    // Round 4
    a = step(I, a, b, c, d, words[0], S4[0], 0xf4292244);
    d = step(I, d, a, b, c, words[7], S4[1], 0x432aff97);
    c = step(I, c, d, a, b, words[14], S4[2], 0xab9423a7);
    b = step(I, b, c, d, a, words[5], S4[3], 0xfc93a039);
    a = step(I, a, b, c, d, words[12], S4[0], 0x655b59c3);
    d = step(I, d, a, b, c, words[3], S4[1], 0x8f0ccc92);
    c = step(I, c, d, a, b, words[10], S4[2], 0xffeff47d);
    b = step(I, b, c, d, a, words[1], S4[3], 0x85845dd1);
    a = step(I, a, b, c, d, words[8], S4[0], 0x6fa87e4f);
    d = step(I, d, a, b, c, words[15], S4[1], 0xfe2ce6e0);
    c = step(I, c, d, a, b, words[6], S4[2], 0xa3014314);
    b = step(I, b, c, d, a, words[13], S4[3], 0x4e0811a1);
    a = step(I, a, b, c, d, words[4], S4[0], 0xf7537e82);
    d = step(I, d, a, b, c, words[11], S4[1], 0xbd3af235);
    c = step(I, c, d, a, b, words[2], S4[2], 0x2ad7d2bb);
    b = step(I, b, c, d, a, words[9], S4[3], 0xeb86d391);

    this.h0 = (this.h0 + a) | 0;
    this.h1 = (this.h1 + b) | 0;
    this.h2 = (this.h2 + c) | 0;
    this.h3 = (this.h3 + d) | 0;
  }
}

// ==========================================
// 4. SHA-1 (Incremental SHA-1)
// ==========================================
export class SHA1 {
  private h = new Uint32Array([0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0]);
  private buffer = new Uint8Array(64);
  private bufferLen = 0;
  private totalLen = BigInt(0);

  update(chunk: Uint8Array): void {
    this.totalLen += BigInt(chunk.length);
    let offset = 0;
    while (offset < chunk.length) {
      const bytesToCopy = Math.min(chunk.length - offset, 64 - this.bufferLen);
      this.buffer.set(chunk.subarray(offset, offset + bytesToCopy), this.bufferLen);
      this.bufferLen += bytesToCopy;
      offset += bytesToCopy;

      if (this.bufferLen === 64) {
        this.processBlock(this.buffer);
        this.bufferLen = 0;
      }
    }
  }

  finalize(): string {
    const bitLen = this.totalLen * BigInt(8);
    const padding = new Uint8Array(128);
    padding[0] = 0x80;

    const padLen = (this.bufferLen < 56) ? (56 - this.bufferLen) : (120 - this.bufferLen);
    const finalBlock = new Uint8Array(this.bufferLen + padLen + 8);
    finalBlock.set(this.buffer.subarray(0, this.bufferLen), 0);
    finalBlock.set(padding.subarray(0, padLen), this.bufferLen);

    const view = new DataView(finalBlock.buffer, finalBlock.byteOffset, finalBlock.byteLength);
    view.setUint32(finalBlock.length - 8, Number(bitLen >> BigInt(32)), false);
    view.setUint32(finalBlock.length - 4, Number(bitLen & BigInt(0xFFFFFFFF)), false);

    for (let i = 0; i < finalBlock.length; i += 64) {
      this.processBlock(finalBlock.subarray(i, i + 64));
    }

    return Array.from(this.h).map(w => w.toString(16).padStart(8, "0")).join("");
  }

  private processBlock(block: Uint8Array): void {
    const w = new Uint32Array(80);
    const view = new DataView(block.buffer, block.byteOffset, block.byteLength);
    
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(i * 4, false);
    }
    for (let i = 16; i < 80; i++) {
      const val = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = (val << 1) | (val >>> 31);
    }

    let a = this.h[0], b = this.h[1], c = this.h[2], d = this.h[3], e = this.h[4];

    for (let i = 0; i < 80; i++) {
      let f = 0, k = 0;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5A827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ED9EBA1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8F1BBCDC;
      } else {
        f = b ^ c ^ d;
        k = 0xCA62C1D6;
      }

      const temp = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0;
      e = d;
      d = c;
      c = (b << 30) | (b >>> 2);
      b = a;
      a = temp;
    }

    this.h[0] = (this.h[0] + a) | 0;
    this.h[1] = (this.h[1] + b) | 0;
    this.h[2] = (this.h[2] + c) | 0;
    this.h[3] = (this.h[3] + d) | 0;
    this.h[4] = (this.h[4] + e) | 0;
  }
}

// ==========================================
// 5. SHA-256 / SHA-224 (Incremental)
// ==========================================
export class SHA256 {
  private h: Uint32Array;
  private buffer = new Uint8Array(64);
  private bufferLen = 0;
  private totalLen = BigInt(0);
  private is224: boolean;

  constructor(is224 = false) {
    this.is224 = is224;
    this.h = is224 
      ? new Uint32Array([0xc1059ed8, 0x367cd507, 0x3070dd17, 0xf70e5939, 0xffc00b31, 0x68581511, 0x64f98fa7, 0xbefa4fa4])
      : new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  }

  update(chunk: Uint8Array): void {
    this.totalLen += BigInt(chunk.length);
    let offset = 0;
    while (offset < chunk.length) {
      const bytesToCopy = Math.min(chunk.length - offset, 64 - this.bufferLen);
      this.buffer.set(chunk.subarray(offset, offset + bytesToCopy), this.bufferLen);
      this.bufferLen += bytesToCopy;
      offset += bytesToCopy;

      if (this.bufferLen === 64) {
        this.processBlock(this.buffer);
        this.bufferLen = 0;
      }
    }
  }

  finalize(): string {
    const bitLen = this.totalLen * BigInt(8);
    const padding = new Uint8Array(128);
    padding[0] = 0x80;

    const padLen = (this.bufferLen < 56) ? (56 - this.bufferLen) : (120 - this.bufferLen);
    const finalBlock = new Uint8Array(this.bufferLen + padLen + 8);
    finalBlock.set(this.buffer.subarray(0, this.bufferLen), 0);
    finalBlock.set(padding.subarray(0, padLen), this.bufferLen);

    const view = new DataView(finalBlock.buffer, finalBlock.byteOffset, finalBlock.byteLength);
    view.setUint32(finalBlock.length - 8, Number(bitLen >> BigInt(32)), false);
    view.setUint32(finalBlock.length - 4, Number(bitLen & BigInt(0xFFFFFFFF)), false);

    for (let i = 0; i < finalBlock.length; i += 64) {
      this.processBlock(finalBlock.subarray(i, i + 64));
    }

    const limit = this.is224 ? 7 : 8;
    return Array.from(this.h.slice(0, limit)).map(w => w.toString(16).padStart(8, "0")).join("");
  }

  private processBlock(block: Uint8Array): void {
    const w = new Uint32Array(64);
    const view = new DataView(block.buffer, block.byteOffset, block.byteLength);

    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(i * 4, false);
    }

    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];

    const ror = (x: number, n: number) => (x >>> n) | (x << (32 - n));

    for (let i = 16; i < 64; i++) {
      const s0 = ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }

    let a = this.h[0], b = this.h[1], c = this.h[2], d = this.h[3], e = this.h[4], f = this.h[5], g = this.h[6], h = this.h[7];

    for (let i = 0; i < 64; i++) {
      const s1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + K[i] + w[i]) | 0;
      const s0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    this.h[0] = (this.h[0] + a) | 0;
    this.h[1] = (this.h[1] + b) | 0;
    this.h[2] = (this.h[2] + c) | 0;
    this.h[3] = (this.h[3] + d) | 0;
    this.h[4] = (this.h[4] + e) | 0;
    this.h[5] = (this.h[5] + f) | 0;
    this.h[6] = (this.h[6] + g) | 0;
    this.h[7] = (this.h[7] + h) | 0;
  }
}

// ==========================================
// 6. SHA-512 / SHA-384 (64-bit Word Arrays)
// ==========================================
export class SHA512 {
  private h: BigUint64Array;
  private buffer = new Uint8Array(128);
  private bufferLen = 0;
  private totalLen = BigInt(0);
  private is384: boolean;

  constructor(is384 = false) {
    this.is384 = is384;
    this.h = is384
      ? new BigUint64Array([
          BigInt("0xcbbb9d5dc1059ed8"), BigInt("0x629a292a367cd507"), BigInt("0x9159015a3070dd17"), BigInt("0x152fecd8f70e5939"),
          BigInt("0x67332667ffc00b31"), BigInt("0x8eb44a8768581511"), BigInt("0xdb0c2e0d64f98fa7"), BigInt("0x47b5481dbefa4fa4")
        ])
      : new BigUint64Array([
          BigInt("0x6a09e667f3bcc908"), BigInt("0xbb67ae8584caa73b"), BigInt("0x3c6ef372fe94f82b"), BigInt("0xa54ff53a5f1d36f1"),
          BigInt("0x510e527fade682d1"), BigInt("0x9b05688c2b3e6c1f"), BigInt("0x1f83d9abfb41bd6b"), BigInt("0x5be0cd19137e2179")
        ]);
  }

  update(chunk: Uint8Array): void {
    this.totalLen += BigInt(chunk.length);
    let offset = 0;
    while (offset < chunk.length) {
      const bytesToCopy = Math.min(chunk.length - offset, 128 - this.bufferLen);
      this.buffer.set(chunk.subarray(offset, offset + bytesToCopy), this.bufferLen);
      this.bufferLen += bytesToCopy;
      offset += bytesToCopy;

      if (this.bufferLen === 128) {
        this.processBlock(this.buffer);
        this.bufferLen = 0;
      }
    }
  }

  finalize(): string {
    const bitLen = this.totalLen * BigInt(8);
    const padding = new Uint8Array(256);
    padding[0] = 0x80;

    const padLen = (this.bufferLen < 112) ? (112 - this.bufferLen) : (240 - this.bufferLen);
    const finalBlock = new Uint8Array(this.bufferLen + padLen + 16);
    finalBlock.set(this.buffer.subarray(0, this.bufferLen), 0);
    finalBlock.set(padding.subarray(0, padLen), this.bufferLen);

    const view = new DataView(finalBlock.buffer, finalBlock.byteOffset, finalBlock.byteLength);
    // 128-bit length representation
    view.setUint32(finalBlock.length - 8, Number(bitLen >> BigInt(32)), false);
    view.setUint32(finalBlock.length - 4, Number(bitLen & BigInt(0xFFFFFFFF)), false);

    for (let i = 0; i < finalBlock.length; i += 128) {
      this.processBlock(finalBlock.subarray(i, i + 128));
    }

    const limit = this.is384 ? 6 : 8;
    return Array.from(this.h.slice(0, limit)).map(w => w.toString(16).padStart(16, "0")).join("");
  }

  private processBlock(block: Uint8Array): void {
    const w = new BigUint64Array(80);
    const view = new DataView(block.buffer, block.byteOffset, block.byteLength);

    for (let i = 0; i < 16; i++) {
      w[i] = view.getBigUint64(i * 8, false);
    }

    const K64 = [
      BigInt("0x428a2f9871374491"), BigInt("0x7137449123ef65cd"), BigInt("0xb5c0fbcfec4d3b2f"), BigInt("0xe9b5dba58189dbbc"),
      BigInt("0x3956c25bf348b538"), BigInt("0x59f111f1b605d019"), BigInt("0x923f82a4af194f9b"), BigInt("0xab1c5ed5da6d8118"),
      BigInt("0xd807aa98a3030242"), BigInt("0x12835b0145706fbe"), BigInt("0x243185be4ee4b28c"), BigInt("0x550c7dc3d5ffb4e2"),
      BigInt("0x72be5d74f27b896f"), BigInt("0x80deb1fe3b1696b1"), BigInt("0x9bdc06a725c71235"), BigInt("0xc19bf174cf692694"),
      BigInt("0xe49b69c19ef14ad2"), BigInt("0xefbe4786384f25e3"), BigInt("0x0fc19dc68b8cd5b5"), BigInt("0x240ca1cc77ac9c65"),
      BigInt("0x2de92c6f592b0275"), BigInt("0x4a7484aa6ea6e483"), BigInt("0x5cb0a9dcbd41fbd4"), BigInt("0x76f988da831153b5"),
      BigInt("0x983e5152ee66dfab"), BigInt("0xa831c66d2db43210"), BigInt("0xb00327c898fb213f"), BigInt("0xbf597fc7beef0ee4"),
      BigInt("0xc6e00bf33da88fc2"), BigInt("0xd5a79147930aa725"), BigInt("0x06ca6351e003826f"), BigInt("0x142929670a0e6e70"),
      BigInt("0x27b70a8546d22ffc"), BigInt("0x2e1b21385c26c926"), BigInt("0x4d2c6dfc5ac42aed"), BigInt("0x53380d139d95b3df"),
      BigInt("0x650a73548baf63de"), BigInt("0x766a0abb3c77b208"), BigInt("0x81c2c92e47edaee6"), BigInt("0x92722c851482353b"),
      BigInt("0xa2bfe8a14cf10364"), BigInt("0xa81a664bbc423001"), BigInt("0xc24b8b70d0f89791"), BigInt("0xc76c51a30654be30"),
      BigInt("0xd192e819d6ef5218"), BigInt("0xd69906245565a910"), BigInt("0xf40e35855771202a"), BigInt("0x106aa07032bbd1b8"),
      BigInt("0x19a4c116b8d2d0c8"), BigInt("0x1e376c085141ab53"), BigInt("0x2748774cdf8eeb99"), BigInt("0x34b0bcb5e19b48a8"),
      BigInt("0x391c0cb3c5c95a63"), BigInt("0x4ed8aa4ae3418acb"), BigInt("0x5b9cca4f7763e373"), BigInt("0x682e6ff3d6b2b8a3"),
      BigInt("0x748f82ee5defb2fc"), BigInt("0x78a5636f43172f60"), BigInt("0x84c87814a1f0ab72"), BigInt("0x8cc702081a6439ec"),
      BigInt("0x90befffa23631e28"), BigInt("0xa4506cebde82bde9"), BigInt("0xbef9a3f7b2c67915"), BigInt("0xc67178f2e372532b")
    ];

    const ror = (x: bigint, n: bigint) => (x >> n) | (x << (BigInt(64) - n));

    for (let i = 16; i < 80; i++) {
      const s0 = ror(w[i - 15], BigInt(1)) ^ ror(w[i - 15], BigInt(8)) ^ (w[i - 15] >> BigInt(7));
      const s1 = ror(w[i - 2], BigInt(19)) ^ ror(w[i - 2], BigInt(61)) ^ (w[i - 2] >> BigInt(6));
      w[i] = BigInt.asUintN(64, w[i - 16] + s0 + w[i - 7] + s1);
    }

    let a = this.h[0], b = this.h[1], c = this.h[2], d = this.h[3], e = this.h[4], f = this.h[5], g = this.h[6], h = this.h[7];

    for (let i = 0; i < 80; i++) {
      const s1 = ror(e, BigInt(14)) ^ ror(e, BigInt(18)) ^ ror(e, BigInt(41));
      const ch = (e & f) ^ (~e & g);
      const temp1 = BigInt.asUintN(64, h + s1 + ch + K64[i] + w[i]);
      const s0 = ror(a, BigInt(28)) ^ ror(a, BigInt(34)) ^ ror(a, BigInt(39));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = BigInt.asUintN(64, s0 + maj);

      h = g;
      g = f;
      f = e;
      e = BigInt.asUintN(64, d + temp1);
      d = c;
      c = b;
      b = a;
      a = BigInt.asUintN(64, temp1 + temp2);
    }

    this.h[0] = BigInt.asUintN(64, this.h[0] + a);
    this.h[1] = BigInt.asUintN(64, this.h[1] + b);
    this.h[2] = BigInt.asUintN(64, this.h[2] + c);
    this.h[3] = BigInt.asUintN(64, this.h[3] + d);
    this.h[4] = BigInt.asUintN(64, this.h[4] + e);
    this.h[5] = BigInt.asUintN(64, this.h[5] + f);
    this.h[6] = BigInt.asUintN(64, this.h[6] + g);
    this.h[7] = BigInt.asUintN(64, this.h[7] + h);
  }
}
