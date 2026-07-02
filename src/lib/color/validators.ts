// src/lib/color/validators.ts

export interface ValidationResult<T = any> {
  isValid: boolean;
  error?: string;
  parsed?: T;
}

// Map of standard CSS named colors to hex values
export const CSS_NAMED_COLORS: Record<string, string> = {
  aliceblue: "#f0f8ff", antiquewhite: "#faebd7", aqua: "#00ffff", aquamarine: "#7fffd4", azure: "#f0ffff",
  beige: "#f5f5dc", bisque: "#ffe4c4", black: "#000000", blanchedalmond: "#ffebcd", blue: "#0000ff",
  blueviolet: "#8a2be2", brown: "#a52a2a", burlywood: "#deb887", cadetblue: "#5f9ea0", chartreuse: "#7fff00",
  chocolate: "#d2691e", coral: "#ff7f50", cornflowerblue: "#6495ed", cornsilk: "#fff8dc", crimson: "#dc143c",
  cyan: "#00ffff", darkblue: "#00008b", darkcyan: "#008b8b", darkgoldenrod: "#b8860b", darkgray: "#a9a9a9",
  darkgreen: "#006400", darkgrey: "#a9a9a9", darkkhaki: "#bdb76b", darkmagenta: "#8b008b", darkolivegreen: "#556b2f",
  darkorange: "#ff8c00", darkorchid: "#9932cc", darkred: "#8b0000", darksalmon: "#e9967a", darkseagreen: "#8fbc8f",
  darkslateintegrate: "#2f4f4f", darkslategrey: "#2f4f4f", darkturquoise: "#00ced1", darkviolet: "#9400d3",
  deeppink: "#ff1493", deepskyblue: "#00bfff", dimgray: "#696969", dimgrey: "#696969", dodgerblue: "#1e90ff",
  firebrick: "#b22222", floralwhite: "#fffaf0", forestgreen: "#228b22", fuchsia: "#ff00ff", gainsboro: "#dcdcdc",
  ghostwhite: "#f8f8ff", gold: "#ffd700", goldenrod: "#daa520", gray: "#808080", green: "#008000",
  greenyellow: "#adff2f", grey: "#808080", honeydew: "#f0fff0", hotpink: "#ff69b4", indianred: "#cd5c5c",
  indigo: "#4b0082", ivory: "#fffff0", khaki: "#f0e68c", lavender: "#e6e6fa", lavenderblush: "#fff0f5",
  lawngreen: "#7cfc00", lemonchiffon: "#fffacd", lightblue: "#add8e6", lightcoral: "#f08080", lightcyan: "#e0ffff",
  lightgoldenrodyellow: "#fafad2", lightgray: "#d3d3d3", lightgreen: "#90ee90", lightgrey: "#d3d3d3", lightpink: "#ffb6c1",
  lightsalmon: "#ffa07a", lightseagreen: "#20b2aa", lightskyblue: "#87cefa", lightslateintegrate: "#778899", lightslategrey: "#778899",
  lightsteelblue: "#b0c4de", lightyellow: "#ffffe0", lime: "#00ff00", limegreen: "#32cd32", linen: "#faf0e6",
  magenta: "#ff00ff", maroon: "#800000", mediumaquamarine: "#66cdaa", mediumblue: "#0000cd", mediumorchid: "#ba55d3",
  mediumpurple: "#9370db", mediumseagreen: "#3cb371", mediumslateblue: "#7b68ee", mediumspringgreen: "#00fa9a", mediumturquoise: "#48d1cc",
  mediumvioletred: "#c71585", midnightblue: "#191970", mintcream: "#f5fffa", mistyrose: "#ffe4e1", moccasin: "#ffe4b5",
  navajowhite: "#ffdead", navy: "#000080", oldlace: "#fdf5e6", olive: "#800000", olivedrab: "#6b8e23",
  orange: "#ffa500", orangered: "#ff4500", orchid: "#da70d6", palegoldenrod: "#eee8aa", palegreen: "#98fb98",
  paleturquoise: "#afeeee", palevioletred: "#db7093", papayawhip: "#ffefd5", peachpuff: "#ffdab9", peru: "#cd853f",
  pink: "#ffc0cb", plum: "#dda0dd", powderblue: "#b0e0e6", purple: "#800080", rebeccapurple: "#663399",
  red: "#ff0000", rosybrown: "#bc8f8f", royalblue: "#4169e1", saddlebrown: "#8b4513", salmon: "#fa8072",
  sandybrown: "#f4a460", seagreen: "#2e8b57", seashell: "#fff5ee", sienna: "#a0522d", silver: "#c0c0c0",
  skyblue: "#87ceeb", slateintegrate: "#708090", slategrey: "#708090", snow: "#fffafa", springgreen: "#00ff7f",
  steelblue: "#4682b4", tan: "#d2b48c", teal: "#008080", thistle: "#d8bfd8", tomato: "#ff6347",
  turquoise: "#40e0d0", violet: "#ee82ee", wheat: "#f5deb3", white: "#ffffff", whitesmoke: "#f5f5f5",
  yellow: "#ffff00", yellowgreen: "#9acd32", transparent: "#00000000"
};

// Clean whitespace, convert to lowercase for uniform checks
export function cleanInput(str: string): string {
  return str.trim().replace(/\s+/g, "").toLowerCase();
}

// Value clamp helpers
export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function clampRgba(r: number, g: number, b: number, a: number): { r: number; g: number; b: number; a: number } {
  return {
    r: clamp(Math.round(r), 0, 255),
    g: clamp(Math.round(g), 0, 255),
    b: clamp(Math.round(b), 0, 255),
    a: clamp(a, 0, 1)
  };
}

// 1. HEX Validation
export function validateHex(input: string): ValidationResult<{ hex: string; hasAlpha: boolean }> {
  let hex = input.trim();
  if (!hex.startsWith("#")) {
    hex = "#" + hex;
  }
  hex = hex.toUpperCase();

  // Validate regex patterns for short HEX, normal HEX, HEX with alpha, etc.
  const hex3 = /^#[0-9A-F]{3}$/;
  const hex4 = /^#[0-9A-F]{4}$/;
  const hex6 = /^#[0-9A-F]{6}$/;
  const hex8 = /^#[0-9A-F]{8}$/;

  if (hex6.test(hex)) {
    return { isValid: true, parsed: { hex, hasAlpha: false } };
  }
  if (hex8.test(hex)) {
    return { isValid: true, parsed: { hex, hasAlpha: true } };
  }
  if (hex3.test(hex)) {
    // Expand to HEX6
    const r = hex[1];
    const g = hex[2];
    const b = hex[3];
    return { isValid: true, parsed: { hex: `#${r}${r}${g}${g}${b}${b}`, hasAlpha: false } };
  }
  if (hex4.test(hex)) {
    // Expand to HEX8
    const r = hex[1];
    const g = hex[2];
    const b = hex[3];
    const a = hex[4];
    return { isValid: true, parsed: { hex: `#${r}${r}${g}${g}${b}${b}${a}${a}`, hasAlpha: true } };
  }

  return { isValid: false, error: "Invalid Hex string. Supported formats: #RGB, #RGBA, #RRGGBB, #RRGGBBAA." };
}

// Helper to parse percentages or raw numeric parameters
function parseColorParam(valStr: string, maxVal: number): number {
  if (valStr.endsWith("%")) {
    return (parseFloat(valStr) / 100) * maxVal;
  }
  return parseFloat(valStr);
}

// 2. RGB Validation
export function validateRgb(input: string): ValidationResult<{ r: number; g: number; b: number; a: number }> {
  const cleaned = cleanInput(input);
  
  // Named color check
  if (CSS_NAMED_COLORS[cleaned]) {
    const hex = CSS_NAMED_COLORS[cleaned];
    const r = parseInt(hex.substring(1, 3), 16);
    const g = parseInt(hex.substring(3, 5), 16);
    const b = parseInt(hex.substring(5, 7), 16);
    const a = hex.length === 9 ? parseInt(hex.substring(7, 9), 16) / 255 : 1;
    return { isValid: true, parsed: { r, g, b, a } };
  }

  // Functional notation check: rgb(...) or rgba(...)
  const match = cleaned.match(/^rgba?\(([+-]?\d+%?|[+-]?\d*\.\d+%?),([+-]?\d+%?|[+-]?\d*\.\d+%?),([+-]?\d+%?|[+-]?\d*\.\d+%?)(?:,([+-]?\d*\.?\d+%?))?\)$/);
  if (match) {
    const r = clamp(parseColorParam(match[1], 255), 0, 255);
    const g = clamp(parseColorParam(match[2], 255), 0, 255);
    const b = clamp(parseColorParam(match[3], 255), 0, 255);
    const aStr = match[4];
    const a = aStr !== undefined ? clamp(aStr.endsWith("%") ? parseFloat(aStr)/100 : parseFloat(aStr), 0, 1) : 1;
    return { isValid: true, parsed: { r, g, b, a } };
  }

  // Comma or space separated fallback (e.g. 255, 255, 255)
  const parts = cleaned.split(/[,,/]/).filter(Boolean);
  if (parts.length === 3 || parts.length === 4) {
    const r = clamp(parseColorParam(parts[0], 255), 0, 255);
    const g = clamp(parseColorParam(parts[1], 255), 0, 255);
    const b = clamp(parseColorParam(parts[2], 255), 0, 255);
    const a = parts[3] !== undefined ? clamp(parts[3].endsWith("%") ? parseFloat(parts[3])/100 : parseFloat(parts[3]), 0, 1) : 1;
    
    if (!isNaN(r) && !isNaN(g) && !isNaN(b) && !isNaN(a)) {
      return { isValid: true, parsed: { r, g, b, a } };
    }
  }

  return { isValid: false, error: "Invalid RGB structure. Use rgb(r, g, b) or comma separated values like 255, 255, 255." };
}

// 3. HSL Validation
export function validateHsl(input: string): ValidationResult<{ h: number; s: number; l: number; a: number }> {
  const cleaned = cleanInput(input);
  
  // Functional notation: hsl(...) or hsla(...)
  const match = cleaned.match(/^hsla?\(([+-]?\d*\.?\d+)(deg|rad|turn)?,([+-]?\d*\.?\d+)%,([+-]?\d*\.?\d+)%(?:,([+-]?\d*\.?\d+%?))?\)$/);
  if (match) {
    let h = parseFloat(match[1]);
    const unit = match[2];
    if (unit === "rad") h = h * (180 / Math.PI);
    if (unit === "turn") h = h * 360;
    
    // Normalize hue between 0 and 360
    h = ((h % 360) + 360) % 360;
    
    const s = clamp(parseFloat(match[3]), 0, 100);
    const l = clamp(parseFloat(match[4]), 0, 100);
    const aStr = match[5];
    const a = aStr !== undefined ? clamp(aStr.endsWith("%") ? parseFloat(aStr)/100 : parseFloat(aStr), 0, 1) : 1;
    return { isValid: true, parsed: { h, s, l, a } };
  }

  // Comma separated H, S%, L%[, A]
  const parts = cleaned.split(",").filter(Boolean);
  if (parts.length === 3 || parts.length === 4) {
    let h = parseFloat(parts[0]);
    h = ((h % 360) + 360) % 360;
    const s = clamp(parseFloat(parts[1].replace("%", "")), 0, 100);
    const l = clamp(parseFloat(parts[2].replace("%", "")), 0, 100);
    const a = parts[3] !== undefined ? clamp(parseFloat(parts[3].replace("%", "")) / (parts[3].includes("%") ? 100 : 1), 0, 1) : 1;

    if (!isNaN(h) && !isNaN(s) && !isNaN(l) && !isNaN(a)) {
      return { isValid: true, parsed: { h, s, l, a } };
    }
  }

  return { isValid: false, error: "Invalid HSL structure. Format: hsl(h, s%, l%) or comma-separated numbers." };
}

// 4. CMYK Validation
export function validateCmyk(input: string): ValidationResult<{ c: number; m: number; y: number; k: number }> {
  const cleaned = cleanInput(input);
  const match = cleaned.match(/^cmyk\(([+-]?\d*\.?\d+)%,([+-]?\d*\.?\d+)%,([+-]?\d*\.?\d+)%,([+-]?\d*\.?\d+)%\)$/);
  if (match) {
    const c = clamp(parseFloat(match[1]), 0, 100);
    const m = clamp(parseFloat(match[2]), 0, 100);
    const y = clamp(parseFloat(match[3]), 0, 100);
    const k = clamp(parseFloat(match[4]), 0, 100);
    return { isValid: true, parsed: { c, m, y, k } };
  }

  const parts = cleaned.split(",").filter(Boolean);
  if (parts.length === 4) {
    const c = clamp(parseFloat(parts[0].replace("%", "")), 0, 100);
    const m = clamp(parseFloat(parts[1].replace("%", "")), 0, 100);
    const y = clamp(parseFloat(parts[2].replace("%", "")), 0, 100);
    const k = clamp(parseFloat(parts[3].replace("%", "")), 0, 100);

    if (!isNaN(c) && !isNaN(m) && !isNaN(y) && !isNaN(k)) {
      return { isValid: true, parsed: { c, m, y, k } };
    }
  }

  return { isValid: false, error: "Invalid CMYK structure. Format: cmyk(c%, m%, y%, k%) or comma-separated numbers." };
}

// 5. HSV Validation
export function validateHsv(input: string): ValidationResult<{ h: number; s: number; v: number; a: number }> {
  const cleaned = cleanInput(input);
  const match = cleaned.match(/^hsva?\(([+-]?\d*\.?\d+),([+-]?\d*\.?\d+)%,([+-]?\d*\.?\d+)%(?:,([+-]?\d*\.?\d+%?))?\)$/);
  if (match) {
    let h = parseFloat(match[1]);
    h = ((h % 360) + 360) % 360;
    const s = clamp(parseFloat(match[2]), 0, 100);
    const v = clamp(parseFloat(match[3]), 0, 100);
    const aStr = match[4];
    const a = aStr !== undefined ? clamp(aStr.endsWith("%") ? parseFloat(aStr)/100 : parseFloat(aStr), 0, 1) : 1;
    return { isValid: true, parsed: { h, s, v, a } };
  }

  const parts = cleaned.split(",").filter(Boolean);
  if (parts.length === 3 || parts.length === 4) {
    let h = parseFloat(parts[0]);
    h = ((h % 360) + 360) % 360;
    const s = clamp(parseFloat(parts[1].replace("%", "")), 0, 100);
    const v = clamp(parseFloat(parts[2].replace("%", "")), 0, 100);
    const a = parts[3] !== undefined ? clamp(parseFloat(parts[3].replace("%", "")) / (parts[3].includes("%") ? 100 : 1), 0, 1) : 1;

    if (!isNaN(h) && !isNaN(s) && !isNaN(v) && !isNaN(a)) {
      return { isValid: true, parsed: { h, s, v, a } };
    }
  }

  return { isValid: false, error: "Invalid HSV structure. Format: hsv(h, s%, v%) or comma-separated values." };
}

// 6. XYZ Validation
export function validateXyz(input: string): ValidationResult<{ x: number; y: number; z: number }> {
  const cleaned = cleanInput(input);
  const parts = cleaned.replace(/xyz\(|\)/g, "").split(",").filter(Boolean);
  if (parts.length === 3) {
    const x = clamp(parseFloat(parts[0]), 0, 110);
    const y = clamp(parseFloat(parts[1]), 0, 110);
    const z = clamp(parseFloat(parts[2]), 0, 120);
    if (!isNaN(x) && !isNaN(y) && !isNaN(z)) {
      return { isValid: true, parsed: { x, y, z } };
    }
  }
  return { isValid: false, error: "Invalid XYZ. Format: xyz(x, y, z) where X, Y, Z are relative scales (approx 0-100)." };
}

// 7. LAB Validation
export function validateLab(input: string): ValidationResult<{ l: number; a: number; b: number }> {
  const cleaned = cleanInput(input);
  const parts = cleaned.replace(/lab\(|\)/g, "").split(",").filter(Boolean);
  if (parts.length === 3) {
    const l = clamp(parseFloat(parts[0]), 0, 100);
    const a = clamp(parseFloat(parts[1]), -128, 127);
    const b = clamp(parseFloat(parts[2]), -128, 127);
    if (!isNaN(l) && !isNaN(a) && !isNaN(b)) {
      return { isValid: true, parsed: { l, a, b } };
    }
  }
  return { isValid: false, error: "Invalid LAB. Format: lab(L, a, b) where L is 0-100, and a, b are -128 to 127." };
}

// 8. LCH Validation
export function validateLch(input: string): ValidationResult<{ l: number; c: number; h: number }> {
  const cleaned = cleanInput(input);
  const parts = cleaned.replace(/lch\(|\)/g, "").split(",").filter(Boolean);
  if (parts.length === 3) {
    const l = clamp(parseFloat(parts[0]), 0, 100);
    const c = clamp(parseFloat(parts[1]), 0, 150);
    let h = parseFloat(parts[2]);
    h = ((h % 360) + 360) % 360;
    if (!isNaN(l) && !isNaN(c) && !isNaN(h)) {
      return { isValid: true, parsed: { l, c, h } };
    }
  }
  return { isValid: false, error: "Invalid LCH. Format: lch(L, C, H) where L is 0-100, C is 0-150, H is 0-360." };
}

// 9. OKLAB Validation
export function validateOklab(input: string): ValidationResult<{ l: number; a: number; b: number }> {
  const cleaned = cleanInput(input);
  const parts = cleaned.replace(/oklab\(|\)/g, "").split(",").filter(Boolean);
  if (parts.length === 3) {
    const l = clamp(parseFloat(parts[0]), 0, 1);
    const a = clamp(parseFloat(parts[1]), -0.4, 0.4);
    const b = clamp(parseFloat(parts[2]), -0.4, 0.4);
    if (!isNaN(l) && !isNaN(a) && !isNaN(b)) {
      return { isValid: true, parsed: { l, a, b } };
    }
  }
  return { isValid: false, error: "Invalid OKLAB. Format: oklab(L, a, b) where L is 0-1, and a, b are approx -0.4 to 0.4." };
}

// 10. OKLCH Validation
export function validateOklch(input: string): ValidationResult<{ l: number; c: number; h: number }> {
  const cleaned = cleanInput(input);
  const parts = cleaned.replace(/oklch\(|\)/g, "").split(",").filter(Boolean);
  if (parts.length === 3) {
    const l = clamp(parseFloat(parts[0]), 0, 1);
    const c = clamp(parseFloat(parts[1]), 0, 0.4);
    let h = parseFloat(parts[2]);
    h = ((h % 360) + 360) % 360;
    if (!isNaN(l) && !isNaN(c) && !isNaN(h)) {
      return { isValid: true, parsed: { l, c, h } };
    }
  }
  return { isValid: false, error: "Invalid OKLCH. Format: oklch(L, C, H) where L is 0-1, C is 0-0.4, H is 0-360." };
}
