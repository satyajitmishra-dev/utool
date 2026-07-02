// src/lib/color/simulation.ts

import { RGBA } from "./converters";
import { clamp } from "./validators";

// Helper to convert non-linear sRGB to linear
function toLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

// Helper to convert linear sRGB to non-linear
function toSrgb(c: number): number {
  const comp = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return clamp(Math.round(comp * 255), 0, 255);
}

export type BlindnessType = "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia" | "original";

export function simulateColorBlindness(color: RGBA, type: BlindnessType): RGBA {
  if (type === "original") return color;

  const rL = toLinear(color.r);
  const gL = toLinear(color.g);
  const bL = toLinear(color.b);

  let rSim = rL;
  let gSim = gL;
  let bSim = bL;

  switch (type) {
    case "protanopia":
      // Protanopia matrix (Red-blind)
      rSim = rL * 0.56667 + gL * 0.43333;
      gSim = rL * 0.55833 + gL * 0.44167;
      bSim = gL * 0.24167 + bL * 0.75833;
      break;

    case "deuteranopia":
      // Deuteranopia matrix (Green-blind)
      rSim = rL * 0.625 + gL * 0.375;
      gSim = rL * 0.70 + gL * 0.30;
      bSim = gL * 0.30 + bL * 0.70;
      break;

    case "tritanopia":
      // Tritanopia matrix (Blue-blind)
      rSim = rL * 0.95 + bL * 0.05;
      gSim = gL * 0.43333 + bL * 0.56667;
      bSim = gL * 0.475 + bL * 0.525;
      break;

    case "achromatopsia":
      // Monochromatic luminance calculation
      const gray = rL * 0.2126 + gL * 0.7152 + bL * 0.0722;
      rSim = gray;
      gSim = gray;
      bSim = gray;
      break;
  }

  return {
    r: toSrgb(rSim),
    g: toSrgb(gSim),
    b: toSrgb(bSim),
    a: color.a
  };
}

// Compute accessibility/usability impact score (0 to 100)
// High contrast and color distinction yields higher score
export function getAccessibilityScore(original: RGBA, simulated: RGBA): number {
  const diffR = Math.abs(original.r - simulated.r);
  const diffG = Math.abs(original.g - simulated.g);
  const diffB = Math.abs(original.b - simulated.b);
  const maxDiff = Math.max(diffR, diffG, diffB);
  
  // Score drops if there is a massive shift in perceived color (meaning color-blind people will perceive it completely differently)
  const score = Math.max(0, 100 - (maxDiff / 255) * 100);
  return parseFloat(score.toFixed(1));
}
