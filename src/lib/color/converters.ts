// src/lib/color/converters.ts

import { clamp } from "./validators";

export interface RGBA {
  r: number; // 0 - 255
  g: number; // 0 - 255
  b: number; // 0 - 255
  a: number; // 0 - 1
}

export interface HSL { h: number; s: number; l: number; a: number }
export interface HSV { h: number; s: number; v: number; a: number }
export interface CMYK { c: number; m: number; y: number; k: number }
export interface XYZ { x: number; y: number; z: number }
export interface LAB { l: number; a: number; b: number }
export interface LCH { l: number; c: number; h: number }
export interface OKLAB { l: number; a: number; b: number }
export interface OKLCH { l: number; c: number; h: number }

// --- sRGB Gamma Companding Utilities ---
// Compand from linear to non-linear sRGB
function compand(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

// Inverse compand from non-linear sRGB to linear sRGB
function inverseCompand(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

// Reference white point D65 constants
const XN = 95.0489;
const YN = 100.0;
const ZN = 108.884;

// --- converters ---

// 1. RGB ⇄ HEX
export function rgbToHex({ r, g, b, a }: RGBA): string {
  const toHexStr = (val: number) => {
    const hex = Math.round(val).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };
  
  const hexPart = `#${toHexStr(r)}${toHexStr(g)}${toHexStr(b)}`.toUpperCase();
  if (a >= 0.999) {
    return hexPart;
  }
  const alphaPart = toHexStr(a * 255).toUpperCase();
  return hexPart + alphaPart;
}

export function hexToRgb(hex: string): RGBA {
  let cleaned = hex.trim().replace(/^#/, "");
  if (cleaned.length === 3) {
    cleaned = cleaned[0] + cleaned[0] + cleaned[1] + cleaned[1] + cleaned[2] + cleaned[2];
  } else if (cleaned.length === 4) {
    cleaned = cleaned[0] + cleaned[0] + cleaned[1] + cleaned[1] + cleaned[2] + cleaned[2] + cleaned[3] + cleaned[3];
  }

  const r = parseInt(cleaned.substring(0, 2), 16) || 0;
  const g = parseInt(cleaned.substring(2, 4), 16) || 0;
  const b = parseInt(cleaned.substring(4, 6), 16) || 0;
  let a = 1;
  if (cleaned.length === 8) {
    a = parseInt(cleaned.substring(6, 8), 16) / 255;
  }
  return { r, g, b, a };
}

// 2. RGB ⇄ HSL
export function rgbToHsl({ r, g, b, a }: RGBA): HSL {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const diff = max - min;
  
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (diff !== 0) {
    s = l > 0.5 ? diff / (2 - max - min) : diff / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / diff + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / diff + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / diff + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
    a
  };
}

export function hslToRgb({ h, s, l, a }: HSL): RGBA {
  const hNorm = h / 360;
  const sNorm = s / 100;
  const lNorm = l / 100;

  let r = lNorm;
  let g = lNorm;
  let b = lNorm;

  if (sNorm !== 0) {
    const hue2rgb = (p: number, q: number, t: number) => {
      let tempT = t;
      if (tempT < 0) tempT += 1;
      if (tempT > 1) tempT -= 1;
      if (tempT < 1 / 6) return p + (q - p) * 6 * tempT;
      if (tempT < 1 / 2) return q;
      if (tempT < 2 / 3) return p + (q - p) * (2 / 3 - tempT) * 6;
      return p;
    };

    const q = lNorm < 0.5 ? lNorm * (1 + sNorm) : lNorm + sNorm - lNorm * sNorm;
    const p = 2 * lNorm - q;

    r = hue2rgb(p, q, hNorm + 1 / 3);
    g = hue2rgb(p, q, hNorm);
    b = hue2rgb(p, q, hNorm - 1 / 3);
  }

  return {
    r: clamp(Math.round(r * 255), 0, 255),
    g: clamp(Math.round(g * 255), 0, 255),
    b: clamp(Math.round(b * 255), 0, 255),
    a
  };
}

// 3. RGB ⇄ HSV
export function rgbToHsv({ r, g, b, a }: RGBA): HSV {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const diff = max - min;

  let h = 0;
  const s = max === 0 ? 0 : diff / max;
  const v = max;

  if (diff !== 0) {
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / diff + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / diff + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / diff + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    v: Math.round(v * 100),
    a
  };
}

export function hsvToRgb({ h, s, v, a }: HSV): RGBA {
  const hNorm = h / 360;
  const sNorm = s / 100;
  const vNorm = v / 100;

  let r = 0;
  let g = 0;
  let b = 0;

  const i = Math.floor(hNorm * 6);
  const f = hNorm * 6 - i;
  const p = vNorm * (1 - sNorm);
  const q = vNorm * (1 - f * sNorm);
  const t = vNorm * (1 - (1 - f) * sNorm);

  switch (i % 6) {
    case 0: r = vNorm; g = t; b = p; break;
    case 1: r = q; g = vNorm; b = p; break;
    case 2: r = p; g = vNorm; b = t; break;
    case 3: r = p; g = q; b = vNorm; break;
    case 4: r = t; g = p; b = vNorm; break;
    case 5: r = vNorm; g = p; b = q; break;
  }

  return {
    r: clamp(Math.round(r * 255), 0, 255),
    g: clamp(Math.round(g * 255), 0, 255),
    b: clamp(Math.round(b * 255), 0, 255),
    a
  };
}

// 4. RGB ⇄ CMYK
export function rgbToCmyk({ r, g, b }: RGBA): CMYK {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const k = 1 - Math.max(rNorm, gNorm, bNorm);
  if (k === 1) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }

  const c = (1 - rNorm - k) / (1 - k);
  const m = (1 - gNorm - k) / (1 - k);
  const y = (1 - bNorm - k) / (1 - k);

  return {
    c: Math.round(c * 100),
    m: Math.round(m * 100),
    y: Math.round(y * 100),
    k: Math.round(k * 100)
  };
}

export function cmykToRgb({ c, m, y, k }: CMYK): RGBA {
  const cNorm = c / 100;
  const mNorm = m / 100;
  const yNorm = y / 100;
  const kNorm = k / 100;

  const r = (1 - cNorm) * (1 - kNorm);
  const g = (1 - mNorm) * (1 - kNorm);
  const b = (1 - yNorm) * (1 - kNorm);

  return {
    r: clamp(Math.round(r * 255), 0, 255),
    g: clamp(Math.round(g * 255), 0, 255),
    b: clamp(Math.round(b * 255), 0, 255),
    a: 1
  };
}

// 5. RGB ⇄ XYZ
export function rgbToXyz({ r, g, b }: RGBA): XYZ {
  // Convert sRGB to linear sRGB
  const rLin = inverseCompand(r / 255);
  const gLin = inverseCompand(g / 255);
  const bLin = inverseCompand(b / 255);

  // sRGB to XYZ D65 transformation matrix
  const x = (rLin * 0.4124564 + gLin * 0.3575761 + bLin * 0.1804375) * 100;
  const y = (rLin * 0.2126729 + gLin * 0.7151522 + bLin * 0.0721750) * 100;
  const z = (rLin * 0.0193339 + gLin * 0.1191920 + bLin * 0.9503041) * 100;

  return { x, y, z };
}

export function xyzToRgb({ x, y, z }: XYZ): RGBA {
  const xNorm = x / 100;
  const yNorm = y / 100;
  const zNorm = z / 100;

  // Inverse sRGB D65 transformation matrix
  let rLin = xNorm * 3.2404542 - yNorm * 1.5371385 - zNorm * 0.4985314;
  let gLin = -xNorm * 0.9692660 + yNorm * 1.8760108 + zNorm * 0.0415560;
  let bLin = xNorm * 0.0556434 - yNorm * 0.2040259 + zNorm * 1.0572252;

  // Linear to sRGB gamma companding
  const r = compand(clamp(rLin, 0, 1)) * 255;
  const g = compand(clamp(gLin, 0, 1)) * 255;
  const b = compand(clamp(bLin, 0, 1)) * 255;

  return {
    r: clamp(Math.round(r), 0, 255),
    g: clamp(Math.round(g), 0, 255),
    b: clamp(Math.round(b), 0, 255),
    a: 1
  };
}

// 6. XYZ ⇄ LAB
export function xyzToLab({ x, y, z }: XYZ): LAB {
  const xNorm = x / XN;
  const yNorm = y / YN;
  const zNorm = z / ZN;

  const f = (t: number) => {
    return t > 0.00885645 ? Math.pow(t, 1 / 3) : 7.787037 * t + 16 / 116;
  };

  const fx = f(xNorm);
  const fy = f(yNorm);
  const fz = f(zNorm);

  const l = 116 * fy - 16;
  const a = 500 * (fx - fy);
  const b = 200 * (fy - fz);

  return { l, a, b };
}

export function labToXyz({ l, a, b }: LAB): XYZ {
  const fy = (l + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const fInverse = (t: number) => {
    return t > 0.20689655 ? Math.pow(t, 3) : (t - 16 / 116) / 7.787037;
  };

  const x = fInverse(fx) * XN;
  const y = fInverse(fy) * YN;
  const z = fInverse(fz) * ZN;

  return { x, y, z };
}

// Helper: RGB ⇄ LAB
export function rgbToLab(rgba: RGBA): LAB {
  return xyzToLab(rgbToXyz(rgba));
}
export function labToRgb(lab: LAB): RGBA {
  return xyzToRgb(labToXyz(lab));
}

// 7. LAB ⇄ LCH
export function labToLch({ l, a, b }: LAB): LCH {
  const c = Math.sqrt(a * a + b * b);
  let h = Math.atan2(b, a) * (180 / Math.PI);
  h = h >= 0 ? h : h + 360;
  return { l, c, h };
}

export function lchToLab({ l, c, h }: LCH): LAB {
  const hRad = (h * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);
  return { l, a, b };
}

// Helper: RGB ⇄ LCH
export function rgbToLch(rgba: RGBA): LCH {
  return labToLch(rgbToLab(rgba));
}
export function lchToRgb(lch: LCH): RGBA {
  return labToRgb(lchToLab(lch));
}

// 8. RGB ⇄ OKLAB
export function rgbToOklab({ r, g, b }: RGBA): OKLAB {
  // Linear RGB
  const rLin = inverseCompand(r / 255);
  const gLin = inverseCompand(g / 255);
  const bLin = inverseCompand(b / 255);

  // Linear to LMS
  const l = 0.4122214708 * rLin + 0.5363325363 * gLin + 0.0514459929 * bLin;
  const m = 0.1162287424 * rLin + 0.8002726403 * gLin + 0.0834986173 * bLin;
  const s = 0.0143695033 * rLin + 0.1425769022 * gLin + 0.8430235945 * bLin;

  // Non-linear LMS
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  // LMS to OKLAB
  const lOk = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const aOk = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const bOk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;

  return { l: lOk, a: aOk, b: bOk };
}

export function oklabToRgb({ l, a, b }: OKLAB): RGBA {
  // OKLAB to LMS
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

  // Linear LMS
  const lL = l_ * l_ * l_;
  const mL = m_ * m_ * m_;
  const sL = s_ * s_ * s_;

  // LMS to linear sRGB
  const rLin = +4.0767416621 * lL - 3.3077115913 * mL + 0.2309699292 * sL;
  const gLin = -1.2684380046 * lL + 2.6097574011 * mL - 0.3413193965 * sL;
  const bLin = -0.0041960863 * lL - 0.7034186147 * mL + 1.7076147010 * sL;

  // Linear sRGB to standard sRGB
  const rVal = compand(clamp(rLin, 0, 1)) * 255;
  const gVal = compand(clamp(gLin, 0, 1)) * 255;
  const bVal = compand(clamp(bLin, 0, 1)) * 255;

  return {
    r: clamp(Math.round(rVal), 0, 255),
    g: clamp(Math.round(gVal), 0, 255),
    b: clamp(Math.round(bVal), 0, 255),
    a: 1
  };
}

// 9. OKLAB ⇄ OKLCH
export function oklabToOklch({ l, a, b }: OKLAB): OKLCH {
  const c = Math.sqrt(a * a + b * b);
  let h = Math.atan2(b, a) * (180 / Math.PI);
  h = h >= 0 ? h : h + 360;
  return { l, c, h };
}

export function oklchToOklab({ l, c, h }: OKLCH): OKLAB {
  const hRad = (h * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);
  return { l, a, b };
}

// Helper: RGB ⇄ OKLCH
export function rgbToOklch(rgba: RGBA): OKLCH {
  return oklabToOklch(rgbToOklab(rgba));
}
export function oklchToRgb(oklch: OKLCH): RGBA {
  return oklabToRgb(oklchToOklab(oklch));
}
