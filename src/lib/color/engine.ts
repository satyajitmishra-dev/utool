// src/lib/color/engine.ts

import {
  RGBA, HSL, HSV, CMYK, XYZ, LAB, LCH, OKLAB, OKLCH,
  hexToRgb, rgbToHex, rgbToHsl, hslToRgb, rgbToHsv, hsvToRgb,
  rgbToCmyk, cmykToRgb, rgbToXyz, xyzToRgb, xyzToLab, labToXyz,
  rgbToLab, labToRgb, labToLch, lchToLab, rgbToLch, lchToRgb,
  rgbToOklab, oklabToRgb, oklabToOklch, oklchToOklab, rgbToOklch, oklchToRgb
} from "./converters";

import {
  validateHex, validateRgb, validateHsl, validateCmyk, validateHsv,
  validateXyz, validateLab, validateLch, validateOklab, validateOklch,
  CSS_NAMED_COLORS, cleanInput
} from "./validators";

export interface ColorState {
  rgba: RGBA;
  hex: string;
  hsl: HSL;
  hsv: HSV;
  cmyk: CMYK;
  xyz: XYZ;
  lab: LAB;
  lch: LCH;
  oklab: OKLAB;
  oklch: OKLCH;
}

// Convert an RGBA color to a full synced ColorState
export function syncFromRgba(rgba: RGBA): ColorState {
  const hex = rgbToHex(rgba);
  const hsl = rgbToHsl(rgba);
  const hsv = rgbToHsv(rgba);
  const cmyk = rgbToCmyk(rgba);
  const xyz = rgbToXyz(rgba);
  const lab = xyzToLab(xyz);
  const lch = labToLch(lab);
  const oklab = rgbToOklab(rgba);
  const oklch = oklabToOklch(oklab);

  return { rgba, hex, hsl, hsv, cmyk, xyz, lab, lch, oklab, oklch };
}

// Parse any color string input and return a full synced ColorState
export function parseColorString(input: string): ColorState | null {
  const cleaned = cleanInput(input);
  if (!cleaned) return null;

  // 1. Try Named Color first
  if (CSS_NAMED_COLORS[cleaned]) {
    const hex = CSS_NAMED_COLORS[cleaned];
    return syncFromRgba(hexToRgb(hex));
  }

  // 2. Try hex format
  if (cleaned.startsWith("#") || /^[0-9a-f]{3,8}$/i.test(cleaned)) {
    const hexRes = validateHex(cleaned);
    if (hexRes.isValid && hexRes.parsed) {
      return syncFromRgba(hexToRgb(hexRes.parsed.hex));
    }
  }

  // 3. Try RGB format
  if (cleaned.startsWith("rgb") || cleaned.includes(",")) {
    const rgbRes = validateRgb(cleaned);
    if (rgbRes.isValid && rgbRes.parsed) {
      return syncFromRgba(rgbRes.parsed);
    }
  }

  // 4. Try HSL format
  if (cleaned.startsWith("hsl")) {
    const hslRes = validateHsl(cleaned);
    if (hslRes.isValid && hslRes.parsed) {
      return syncFromRgba(hslToRgb(hslRes.parsed));
    }
  }

  // 5. Try CMYK format
  if (cleaned.startsWith("cmyk")) {
    const cmykRes = validateCmyk(cleaned);
    if (cmykRes.isValid && cmykRes.parsed) {
      return syncFromRgba(cmykToRgb(cmykRes.parsed));
    }
  }

  // 6. Try HSV format
  if (cleaned.startsWith("hsv")) {
    const hsvRes = validateHsv(cleaned);
    if (hsvRes.isValid && hsvRes.parsed) {
      return syncFromRgba(hsvToRgb(hsvRes.parsed));
    }
  }

  // 7. Try XYZ format
  if (cleaned.startsWith("xyz")) {
    const xyzRes = validateXyz(cleaned);
    if (xyzRes.isValid && xyzRes.parsed) {
      return syncFromRgba(xyzToRgb(xyzRes.parsed));
    }
  }

  // 8. Try LAB format
  if (cleaned.startsWith("lab")) {
    const labRes = validateLab(cleaned);
    if (labRes.isValid && labRes.parsed) {
      return syncFromRgba(labToRgb(labRes.parsed));
    }
  }

  // 9. Try LCH format
  if (cleaned.startsWith("lch")) {
    const lchRes = validateLch(cleaned);
    if (lchRes.isValid && lchRes.parsed) {
      return syncFromRgba(lchToRgb(lchRes.parsed));
    }
  }

  // 10. Try OKLAB format
  if (cleaned.startsWith("oklab")) {
    const oklabRes = validateOklab(cleaned);
    if (oklabRes.isValid && oklabRes.parsed) {
      return syncFromRgba(oklabToRgb(oklabRes.parsed));
    }
  }

  // 11. Try OKLCH format
  if (cleaned.startsWith("oklch")) {
    const oklchRes = validateOklch(cleaned);
    if (oklchRes.isValid && oklchRes.parsed) {
      return syncFromRgba(oklchToRgb(oklchRes.parsed));
    }
  }

  return null;
}

// Default state provider (e.g. brand blue #6366F1 / rgb(99, 102, 241))
export function getDefaultColorState(): ColorState {
  return syncFromRgba({ r: 99, g: 102, b: 241, a: 1 });
}

export class ColorEngine {
  public static parse(input: string): ColorState | null {
    return parseColorString(input);
  }

  public static fromRgba(rgba: RGBA): ColorState {
    return syncFromRgba(rgba);
  }

  public static fromHsl(hsl: HSL): ColorState {
    return syncFromRgba(hslToRgb(hsl));
  }

  public static fromHsv(hsv: HSV): ColorState {
    return syncFromRgba(hsvToRgb(hsv));
  }

  public static fromCmyk(cmyk: CMYK): ColorState {
    return syncFromRgba(cmykToRgb(cmyk));
  }

  public static fromXyz(xyz: XYZ): ColorState {
    return syncFromRgba(xyzToRgb(xyz));
  }

  public static fromLab(lab: LAB): ColorState {
    return syncFromRgba(labToRgb(lab));
  }

  public static fromLch(lch: LCH): ColorState {
    return syncFromRgba(lchToRgb(lch));
  }

  public static fromOklab(oklab: OKLAB): ColorState {
    return syncFromRgba(oklabToRgb(oklab));
  }

  public static fromOklch(oklch: OKLCH): ColorState {
    return syncFromRgba(oklchToRgb(oklch));
  }
}
