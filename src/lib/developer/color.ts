// src/lib/developer/color.ts

import {
  RGBA,
  HSL,
  HSV,
  CMYK,
  LAB,
  LCH,
  OKLCH,
  hexToRgb,
  rgbToHex,
  rgbToHsl,
  hslToRgb,
  rgbToHsv,
  hsvToRgb,
  rgbToCmyk,
  cmykToRgb,
  rgbToLab,
  labToRgb,
  rgbToLch,
  lchToRgb,
  rgbToOklch,
  oklchToRgb
} from "../color/converters";
import { checkAccessibility, AccessibilityResults } from "../color/contrast";

export interface ColorSuiteData {
  hex: string;
  rgb: RGBA;
  hsl: HSL;
  hsv: HSV;
  cmyk: CMYK;
  lab: LAB;
  lch: LCH;
  oklch: OKLCH;
}

export function parseColor(colorString: string): ColorSuiteData {
  const rgb = hexToRgb(colorString);
  return {
    hex: rgbToHex(rgb),
    rgb,
    hsl: rgbToHsl(rgb),
    hsv: rgbToHsv(rgb),
    cmyk: rgbToCmyk(rgb),
    lab: rgbToLab(rgb),
    lch: rgbToLch(rgb),
    oklch: rgbToOklch(rgb)
  };
}

export function convertColor(fromFormat: string, value: any): ColorSuiteData {
  let rgb: RGBA;

  switch (fromFormat.toLowerCase()) {
    case "hex":
      rgb = hexToRgb(value);
      break;
    case "rgb":
    case "rgba":
      rgb = value;
      break;
    case "hsl":
      rgb = hslToRgb(value);
      break;
    case "hsv":
      rgb = hsvToRgb(value);
      break;
    case "cmyk":
      rgb = cmykToRgb(value);
      break;
    case "lab":
      rgb = labToRgb(value);
      break;
    case "lch":
      rgb = lchToRgb(value);
      break;
    case "oklch":
      rgb = oklchToRgb(value);
      break;
    default:
      throw new Error(`Unsupported color format: ${fromFormat}`);
  }

  return {
    hex: rgbToHex(rgb),
    rgb,
    hsl: rgbToHsl(rgb),
    hsv: rgbToHsv(rgb),
    cmyk: rgbToCmyk(rgb),
    lab: rgbToLab(rgb),
    lch: rgbToLch(rgb),
    oklch: rgbToOklch(rgb)
  };
}

export function checkContrast(fgHex: string, bgHex: string): AccessibilityResults {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  return checkAccessibility(fg, bg);
}

export function generatePalette(baseHex: string): string[] {
  const base = hexToRgb(baseHex);
  const hsl = rgbToHsl(base);
  const palette: string[] = [];

  // Generate 5 shades of analogous colors
  for (let i = -2; i <= 2; i++) {
    const newHue = (hsl.h + i * 30 + 360) % 360;
    palette.push(rgbToHex(hslToRgb({ ...hsl, h: newHue })));
  }

  return palette;
}
