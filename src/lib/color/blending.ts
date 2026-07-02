// src/lib/color/blending.ts

import { RGBA } from "./converters";
import { clamp } from "./validators";

export type BlendMode =
  | "normal"
  | "multiply"
  | "overlay"
  | "screen"
  | "soft-light"
  | "hard-light"
  | "darken"
  | "lighten"
  | "difference";

function blendChannel(c1: number, c2: number, mode: BlendMode): number {
  const a = c1 / 255;
  const b = c2 / 255;
  let res = b;

  switch (mode) {
    case "multiply":
      res = a * b;
      break;
    case "screen":
      res = 1 - (1 - a) * (1 - b);
      break;
    case "overlay":
      res = a < 0.5 ? 2 * a * b : 1 - 2 * (1 - a) * (1 - b);
      break;
    case "soft-light":
      res = b < 0.5 
        ? 2 * a * b + a * a * (1 - 2 * b) 
        : Math.sqrt(a) * (2 * b - 1) + 2 * a * (1 - b);
      break;
    case "hard-light":
      res = b < 0.5 ? 2 * a * b : 1 - 2 * (1 - a) * (1 - b);
      break;
    case "darken":
      res = Math.min(a, b);
      break;
    case "lighten":
      res = Math.max(a, b);
      break;
    case "difference":
      res = Math.abs(a - b);
      break;
    case "normal":
    default:
      res = b;
      break;
  }
  return clamp(Math.round(res * 255), 0, 255);
}

// Blend two colors by a specific mode and weight (weight is 0-1)
export function blendTwoColors(c1: RGBA, c2: RGBA, weight: number, mode: BlendMode): RGBA {
  const t = clamp(weight, 0, 1);
  
  // Calculate the blend mode output
  const rBlend = blendChannel(c1.r, c2.r, mode);
  const gBlend = blendChannel(c1.g, c2.g, mode);
  const bBlend = blendChannel(c1.b, c2.b, mode);
  const aBlend = clamp(c1.a * (1 - t) + c2.a * t, 0, 1);

  // Interpolate from c1 to the fully blended result based on weight t
  return {
    r: Math.round(c1.r * (1 - t) + rBlend * t),
    g: Math.round(c1.g * (1 - t) + gBlend * t),
    b: Math.round(c1.b * (1 - t) + bBlend * t),
    a: aBlend
  };
}

// Generate blend steps between an array of multiple colors (e.g. 2, 3, or more)
export function generateBlendSteps(colors: RGBA[], steps: number, mode: BlendMode): RGBA[] {
  if (colors.length === 0) return [];
  if (colors.length === 1) return Array(steps).fill(colors[0]);
  if (steps <= 1) return [colors[0]];

  const result: RGBA[] = [];
  const segments = colors.length - 1;

  for (let i = 0; i < steps; i++) {
    const progress = i / (steps - 1); // 0.0 to 1.0
    const scaledProgress = progress * segments;
    const segmentIndex = clamp(Math.floor(scaledProgress), 0, segments - 1);
    const localProgress = scaledProgress - segmentIndex;

    const startColor = colors[segmentIndex];
    const endColor = colors[segmentIndex + 1];

    result.push(blendTwoColors(startColor, endColor, localProgress, mode));
  }

  return result;
}
