// src/lib/color/contrast.ts

import { RGBA, rgbToHsl, hslToRgb } from "./converters";

// Calculate relative luminance for a single sRGB channel (0-255)
export function getChannelLuminance(channelVal: number): number {
  const s = channelVal / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

// Calculate relative luminance of a color
export function getRelativeLuminance({ r, g, b }: RGBA): number {
  const rL = getChannelLuminance(r);
  const gL = getChannelLuminance(g);
  const bL = getChannelLuminance(b);
  return 0.2126 * rL + 0.7152 * gL + 0.0722 * bL;
}

// Calculate contrast ratio between two colors
export function getContrastRatio(fg: RGBA, bg: RGBA): number {
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  
  const lightest = Math.max(l1, l2);
  const darkest = Math.min(l1, l2);
  
  const ratio = (lightest + 0.05) / (darkest + 0.05);
  return parseFloat(ratio.toFixed(2));
}

export interface AccessibilityResults {
  contrastRatio: number;
  normalTextAA: boolean;
  normalTextAAA: boolean;
  largeTextAA: boolean;
  largeTextAAA: boolean;
  uiComponentsAA: boolean;
}

export function checkAccessibility(fg: RGBA, bg: RGBA): AccessibilityResults {
  const ratio = getContrastRatio(fg, bg);
  return {
    contrastRatio: ratio,
    normalTextAA: ratio >= 4.5,
    normalTextAAA: ratio >= 7.0,
    largeTextAA: ratio >= 3.0,
    largeTextAAA: ratio >= 4.5,
    uiComponentsAA: ratio >= 3.0
  };
}

// Recommend alternative accessible foreground colors by adjusting lightness
export function getAccessibilitySuggestions(fg: RGBA, bg: RGBA): {
  aaNormal?: RGBA;
  aaaNormal?: RGBA;
  aaLarge?: RGBA;
  aaaLarge?: RGBA;
} {
  const bgL = getRelativeLuminance(bg);
  const hsl = rgbToHsl(fg);
  
  // Helper to search for a light or dark variant passing target ratio
  const searchLightness = (targetRatio: number): RGBA | undefined => {
    // Try adjusting lightness from current HSL
    // First, check if we should go lighter or darker
    const goLighter = bgL < 0.5; // If background is dark, make foreground lighter, else darker
    
    if (goLighter) {
      for (let l = hsl.l; l <= 100; l++) {
        const testColor = hslToRgb({ ...hsl, l });
        if (getContrastRatio(testColor, bg) >= targetRatio) {
          return testColor;
        }
      }
      // If we couldn't find one going lighter, check going darker
      for (let l = hsl.l; l >= 0; l--) {
        const testColor = hslToRgb({ ...hsl, l });
        if (getContrastRatio(testColor, bg) >= targetRatio) {
          return testColor;
        }
      }
    } else {
      for (let l = hsl.l; l >= 0; l--) {
        const testColor = hslToRgb({ ...hsl, l });
        if (getContrastRatio(testColor, bg) >= targetRatio) {
          return testColor;
        }
      }
      for (let l = hsl.l; l <= 100; l++) {
        const testColor = hslToRgb({ ...hsl, l });
        if (getContrastRatio(testColor, bg) >= targetRatio) {
          return testColor;
        }
      }
    }
    return undefined;
  };

  return {
    aaLarge: searchLightness(3.0),
    aaNormal: searchLightness(4.5),
    aaaLarge: searchLightness(4.5),
    aaaNormal: searchLightness(7.0),
  };
}
