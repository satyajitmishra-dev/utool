// src/lib/color/palette.ts

import { RGBA, HSL, rgbToHsl, hslToRgb, rgbToHex } from "./converters";
import { clamp } from "./validators";

// Blend two colors by weight (weight is 0-1, representing ratio of color2)
export function blendRgba(c1: RGBA, c2: RGBA, weight: number): RGBA {
  const w = clamp(weight, 0, 1);
  return {
    r: Math.round(c1.r * (1 - w) + c2.r * w),
    g: Math.round(c1.g * (1 - w) + c2.g * w),
    b: Math.round(c1.b * (1 - w) + c2.b * w),
    a: c1.a * (1 - w) + c2.a * w
  };
}

// 1. Tints (blend with white)
export function getTints(color: RGBA, steps = 10): RGBA[] {
  const white: RGBA = { r: 255, g: 255, b: 255, a: color.a };
  const tints: RGBA[] = [];
  // From original to near white
  for (let i = 0; i < steps; i++) {
    tints.push(blendRgba(color, white, i / steps));
  }
  return tints;
}

// 2. Shades (blend with black)
export function getShades(color: RGBA, steps = 10): RGBA[] {
  const black: RGBA = { r: 0, g: 0, b: 0, a: color.a };
  const shades: RGBA[] = [];
  for (let i = 0; i < steps; i++) {
    shades.push(blendRgba(color, black, i / steps));
  }
  return shades;
}

// 3. Tones (blend with middle gray)
export function getTones(color: RGBA, steps = 10): RGBA[] {
  const gray: RGBA = { r: 128, g: 128, b: 128, a: color.a };
  const tones: RGBA[] = [];
  for (let i = 0; i < steps; i++) {
    tones.push(blendRgba(color, gray, i / steps));
  }
  return tones;
}

// 4. Opacity Variants
export function getOpacityVariants(color: RGBA): RGBA[] {
  const opacities = [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1];
  return opacities.map((a) => ({ ...color, a }));
}

// 5. Tailwind compatible palette generation (50 - 950)
export function getTailwindPalette(color: RGBA): Record<string, RGBA> {
  const hsl = rgbToHsl(color);
  
  // Custom lightness steps for Tailwind:
  // 50 is very light (97%), 950 is very dark (8%)
  const steps: Record<string, number> = {
    "50": 97,
    "100": 92,
    "200": 85,
    "300": 74,
    "400": 60,
    "500": 48, // Midpoint
    "600": 38,
    "700": 30,
    "800": 21,
    "900": 13,
    "950": 8
  };

  const palette: Record<string, RGBA> = {};
  
  Object.entries(steps).forEach(([label, targetLightness]) => {
    // Adjust saturation slightly for very light / dark tones to keep it natural
    let sAdj = hsl.s;
    if (targetLightness > 85) sAdj = Math.min(100, hsl.s * 0.7); // Desaturate light tones
    if (targetLightness < 20) sAdj = Math.min(100, hsl.s * 1.1); // Saturate dark tones

    palette[label] = hslToRgb({
      h: hsl.h,
      s: sAdj,
      l: targetLightness,
      a: hsl.a
    });
  });

  return palette;
}

// 6. Harmonies
export function getHarmony(color: RGBA, type: "complementary" | "split" | "triadic" | "tetradic" | "square" | "monochromatic" | "analogous"): RGBA[] {
  const hsl = rgbToHsl(color);
  const addHue = (h: number, amt: number) => ((h + amt) % 360 + 360) % 360;

  switch (type) {
    case "complementary":
      return [color, hslToRgb({ ...hsl, h: addHue(hsl.h, 180) })];
    case "split":
      return [
        color,
        hslToRgb({ ...hsl, h: addHue(hsl.h, 150) }),
        hslToRgb({ ...hsl, h: addHue(hsl.h, 210) })
      ];
    case "triadic":
      return [
        color,
        hslToRgb({ ...hsl, h: addHue(hsl.h, 120) }),
        hslToRgb({ ...hsl, h: addHue(hsl.h, 240) })
      ];
    case "tetradic":
      // Rectangle layout
      return [
        color,
        hslToRgb({ ...hsl, h: addHue(hsl.h, 30) }),
        hslToRgb({ ...hsl, h: addHue(hsl.h, 180) }),
        hslToRgb({ ...hsl, h: addHue(hsl.h, 210) })
      ];
    case "square":
      return [
        color,
        hslToRgb({ ...hsl, h: addHue(hsl.h, 90) }),
        hslToRgb({ ...hsl, h: addHue(hsl.h, 180) }),
        hslToRgb({ ...hsl, h: addHue(hsl.h, 270) })
      ];
    case "analogous":
      return [
        hslToRgb({ ...hsl, h: addHue(hsl.h, -30) }),
        color,
        hslToRgb({ ...hsl, h: addHue(hsl.h, 30) })
      ];
    case "monochromatic":
      return [
        hslToRgb({ ...hsl, s: Math.max(10, hsl.s - 30), l: Math.min(90, hsl.l + 25) }),
        hslToRgb({ ...hsl, s: Math.max(10, hsl.s - 15), l: Math.min(90, hsl.l + 12) }),
        color,
        hslToRgb({ ...hsl, s: Math.min(100, hsl.s + 10), l: Math.max(10, hsl.l - 12) }),
        hslToRgb({ ...hsl, s: Math.min(100, hsl.s + 20), l: Math.max(10, hsl.l - 25) })
      ];
  }
}

// 7. Random Palette, Lock Colors, Shuffle
export interface PaletteColor {
  rgba: RGBA;
  hex: string;
  locked: boolean;
}

export function generateRandomColor(): RGBA {
  return {
    r: Math.floor(Math.random() * 256),
    g: Math.floor(Math.random() * 256),
    b: Math.floor(Math.random() * 256),
    a: 1
  };
}

export function generateRandomPalette(size = 5): PaletteColor[] {
  const palette: PaletteColor[] = [];
  for (let i = 0; i < size; i++) {
    const rgba = generateRandomColor();
    palette.push({
      rgba,
      hex: rgbToHex(rgba),
      locked: false
    });
  }
  return palette;
}

export function regenerateUnlockedColors(currentPalette: PaletteColor[]): PaletteColor[] {
  return currentPalette.map((item) => {
    if (item.locked) return item;
    const rgba = generateRandomColor();
    return {
      rgba,
      hex: rgbToHex(rgba),
      locked: false
    };
  });
}

export function shufflePalette(currentPalette: PaletteColor[]): PaletteColor[] {
  // Shuffle items, keeping their lock statuses intact (just shuffle colors among unlocked spots, or random shuffle all)
  const items = [...currentPalette];
  
  // Simple Fisher-Yates shuffle for unlocked items
  const unlockedIdxs: number[] = [];
  items.forEach((item, idx) => {
    if (!item.locked) unlockedIdxs.push(idx);
  });
  
  const unlockedColors = unlockedIdxs.map(idx => items[idx]);
  
  for (let i = unlockedColors.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = unlockedColors[i];
    unlockedColors[i] = unlockedColors[j];
    unlockedColors[j] = temp;
  }
  
  unlockedIdxs.forEach((idx, i) => {
    items[idx] = unlockedColors[i];
  });
  
  return items;
}
