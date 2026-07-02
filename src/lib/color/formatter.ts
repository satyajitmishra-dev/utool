// src/lib/color/formatter.ts

import { RGBA, HSL, HSV, CMYK, XYZ, LAB, LCH, OKLAB, OKLCH, rgbToHex } from "./converters";

export function formatHex(rgba: RGBA): string {
  return rgbToHex(rgba);
}

export function formatRgb({ r, g, b, a }: RGBA): string {
  if (a >= 0.999) {
    return `rgb(${r}, ${g}, ${b})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${parseFloat(a.toFixed(3))})`;
}

export function formatHsl({ h, s, l, a }: HSL): string {
  if (a >= 0.999) {
    return `hsl(${h}, ${s}%, ${l}%)`;
  }
  return `hsla(${h}, ${s}%, ${l}%, ${parseFloat(a.toFixed(3))})`;
}

export function formatHsv({ h, s, v, a }: HSV): string {
  if (a >= 0.999) {
    return `hsv(${h}, ${s}%, ${v}%)`;
  }
  return `hsva(${h}, ${s}%, ${v}%, ${parseFloat(a.toFixed(3))})`;
}

export function formatCmyk({ c, m, y, k }: CMYK): string {
  return `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`;
}

export function formatXyz({ x, y, z }: XYZ, precision = 2): string {
  return `xyz(${x.toFixed(precision)}, ${y.toFixed(precision)}, ${z.toFixed(precision)})`;
}

export function formatLab({ l, a, b }: LAB, precision = 2): string {
  return `lab(${l.toFixed(precision)}, ${a.toFixed(precision)}, ${b.toFixed(precision)})`;
}

export function formatLch({ l, c, h }: LCH, precision = 2): string {
  return `lch(${l.toFixed(precision)}, ${c.toFixed(precision)}, ${h.toFixed(precision)})`;
}

export function formatOklab({ l, a, b }: OKLAB, precision = 4): string {
  return `oklab(${l.toFixed(precision)}, ${a.toFixed(precision)}, ${b.toFixed(precision)})`;
}

export function formatOklch({ l, c, h }: OKLCH, precision = 4): string {
  return `oklch(${l.toFixed(precision)}, ${c.toFixed(precision)}, ${h.toFixed(precision)})`;
}

export function getCssVariable(name: string, rgba: RGBA): string {
  return `--color-${name}: ${formatHex(rgba)};`;
}

export function getTailwindColorSnippet(name: string, rgba: RGBA): string {
  return `"${name}": "${formatHex(rgba)}"`;
}
