// src/lib/color/export.ts

import { RGBA, rgbToHex } from "./converters";

// 1. CSS Variables Export
export function exportToCss(colors: RGBA[], prefix = "color-primary"): string {
  let content = "/* CSS Variables */\n:root {\n";
  colors.forEach((c, idx) => {
    content += `  --${prefix}-${idx + 1}: ${rgbToHex(c)};\n`;
  });
  content += "}";
  return content;
}

// 2. SCSS Export
export function exportToScss(colors: RGBA[], prefix = "color-primary"): string {
  let content = "/* SCSS Variables */\n";
  colors.forEach((c, idx) => {
    content += `$${prefix}-${idx + 1}: ${rgbToHex(c)};\n`;
  });
  return content.trim();
}

// 3. LESS Export
export function exportToLess(colors: RGBA[], prefix = "color-primary"): string {
  let content = "/* LESS Variables */\n";
  colors.forEach((c, idx) => {
    content += `@${prefix}-${idx + 1}: ${rgbToHex(c)};\n`;
  });
  return content.trim();
}

// 4. Tailwind Config Export
export function exportToTailwind(colors: RGBA[], prefix = "primary"): string {
  let content = "colors: {\n";
  content += `  ${prefix}: {\n`;
  colors.forEach((c, idx) => {
    const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
    const step = steps[idx] || (idx + 1) * 100;
    content += `    ${step}: "${rgbToHex(c)}",\n`;
  });
  content += "  }\n}";
  return content;
}

// 5. JSON Design Tokens (W3C standard format)
export function exportToDesignTokens(colors: RGBA[], prefix = "color"): string {
  const tokens: Record<string, any> = {};
  colors.forEach((c, idx) => {
    tokens[`${prefix}_${idx + 1}`] = {
      "$value": rgbToHex(c),
      "$type": "color"
    };
  });
  return JSON.stringify(tokens, null, 2);
}

// 6. Figma Tokens Format
export function exportToFigmaTokens(colors: RGBA[]): string {
  const tokens: Record<string, any> = {};
  colors.forEach((c, idx) => {
    tokens[`Color ${idx + 1}`] = {
      "value": rgbToHex(c),
      "type": "color"
    };
  });
  return JSON.stringify(tokens, null, 2);
}

// 7. Android XML
export function exportToAndroidXml(colors: RGBA[], prefix = "color_primary"): string {
  let content = '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n';
  colors.forEach((c, idx) => {
    content += `    <color name="${prefix}_${idx + 1}">${rgbToHex(c)}</color>\n`;
  });
  content += "</resources>";
  return content;
}

// 8. iOS Swift (UIKit)
export function exportToSwift(colors: RGBA[], prefix = "colorPrimary"): string {
  let content = "// iOS UIKit Colors\nimport UIKit\n\nstruct AppColors {\n";
  colors.forEach((c, idx) => {
    const r = (c.r / 255).toFixed(3);
    const g = (c.g / 255).toFixed(3);
    const b = (c.b / 255).toFixed(3);
    const a = c.a.toFixed(2);
    content += `    static let ${prefix}${idx + 1} = UIColor(red: ${r}, green: ${g}, blue: ${b}, alpha: ${a})\n`;
  });
  content += "}";
  return content;
}

// 9. iOS SwiftUI
export function exportToSwiftUi(colors: RGBA[], prefix = "colorPrimary"): string {
  let content = "// iOS SwiftUI Colors\nimport SwiftUI\n\nstruct AppColors {\n";
  colors.forEach((c, idx) => {
    const r = (c.r / 255).toFixed(3);
    const g = (c.g / 255).toFixed(3);
    const b = (c.b / 255).toFixed(3);
    const a = c.a.toFixed(2);
    content += `    static let ${prefix}${idx + 1} = Color(.sRGB, red: ${r}, green: ${g}, blue: ${b}, opacity: ${a})\n`;
  });
  content += "}";
  return content;
}

// 10. Jetpack Compose (Android)
export function exportToCompose(colors: RGBA[], prefix = "ColorPrimary"): string {
  let content = "// Android Jetpack Compose Colors\nimport androidx.compose.ui.graphics.Color\n\n";
  colors.forEach((c, idx) => {
    const hex = rgbToHex(c).replace("#", "");
    const fullHex = hex.length === 6 ? `FF${hex}` : hex;
    content += `val ${prefix}${idx + 1} = Color(0x${fullHex.toUpperCase()})\n`;
  });
  return content.trim();
}

// 11. Flutter
export function exportToFlutter(colors: RGBA[], prefix = "colorPrimary"): string {
  let content = "// Flutter Colors\nimport 'package:flutter/material.dart';\n\nclass AppColors {\n";
  colors.forEach((c, idx) => {
    const hex = rgbToHex(c).replace("#", "");
    const fullHex = hex.length === 6 ? `FF${hex}` : hex;
    content += `  static const Color ${prefix}${idx + 1} = Color(0x${fullHex.toUpperCase()});\n`;
  });
  content += "}";
  return content;
}

// 12. React Native
export function exportToReactNative(colors: RGBA[], prefix = "colorPrimary"): string {
  let content = "// React Native Colors\nexport const Colors = {\n";
  colors.forEach((c, idx) => {
    content += `  ${prefix}${idx + 1}: '${rgbToHex(c)}',\n`;
  });
  content += "};";
  return content;
}
