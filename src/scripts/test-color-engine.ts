// src/scripts/test-color-engine.ts

import { ColorEngine, ColorState } from "../lib/color/engine";
import { getContrastRatio, checkAccessibility } from "../lib/color/contrast";
import { simulateColorBlindness, getAccessibilityScore } from "../lib/color/simulation";
import { getTints, getShades, getTailwindPalette } from "../lib/color/palette";
import { blendTwoColors } from "../lib/color/blending";
import { exportToTailwind } from "../lib/color/export";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
  console.log(`[PASS] ${message}`);
}

function runTests() {
  console.log("=== RUNNING COLOR ENGINE TESTS ===");

  // 1. Test Parsing & Synced States
  const brandBlue = "#6366F1";
  const state = ColorEngine.parse(brandBlue);
  
  assert(state !== null, "Parse hex brand blue");
  if (state) {
    assert(state.rgba.r === 99 && state.rgba.g === 102 && state.rgba.b === 241, "Hex -> RGB values");
    assert(state.hsl.h === 239 && state.hsl.s === 84 && state.hsl.l === 67, "Hex -> HSL values");
    assert(state.cmyk.c === 59 && state.cmyk.m === 58 && state.cmyk.y === 0 && state.cmyk.k === 5, "Hex -> CMYK values");
  }

  // Test functional formats
  const rgbState = ColorEngine.parse("rgb(255, 0, 0)");
  assert(rgbState !== null && rgbState.rgba.r === 255 && rgbState.rgba.g === 0 && rgbState.rgba.b === 0, "Parse functional rgb(255, 0, 0)");

  const hslState = ColorEngine.parse("hsl(120, 100%, 50%)");
  assert(hslState !== null && hslState.rgba.r === 0 && hslState.rgba.g === 255 && hslState.rgba.b === 0, "Parse functional hsl(120, 100%, 50%)");

  const cmykState = ColorEngine.parse("cmyk(100%, 0%, 100%, 0%)");
  assert(cmykState !== null && cmykState.rgba.r === 0 && cmykState.rgba.g === 255 && cmykState.rgba.b === 0, "Parse functional cmyk(100%, 0%, 100%, 0%)");

  const namedState = ColorEngine.parse("yellow");
  assert(namedState !== null && namedState.rgba.r === 255 && namedState.rgba.g === 255 && namedState.rgba.b === 0, "Parse CSS named color 'yellow'");

  // 2. Test Gamut Clamping
  const overflowState = ColorEngine.parse("rgb(300, -10, 500)");
  assert(overflowState !== null && overflowState.rgba.r === 255 && overflowState.rgba.g === 0 && overflowState.rgba.b === 255, "RGB out-of-range value clamping");

  // 3. Test WCAG Contrast Checker
  const fg = { r: 0, g: 0, b: 0, a: 1 }; // black
  const bg = { r: 255, g: 255, b: 255, a: 1 }; // white
  const ratio = getContrastRatio(fg, bg);
  assert(ratio === 21, `Contrast ratio black on white is 21:1 (Calculated: ${ratio})`);
  
  const accessibility = checkAccessibility(fg, bg);
  assert(accessibility.normalTextAA && accessibility.normalTextAAA && accessibility.uiComponentsAA, "Black on white passes all WCAG levels");

  // 4. Test Color Blindness Daltonization
  if (state) {
    const protanopiaColor = simulateColorBlindness(state.rgba, "protanopia");
    const score = getAccessibilityScore(state.rgba, protanopiaColor);
    assert(protanopiaColor.r !== undefined && protanopiaColor.g !== undefined, "Protanopia simulation runs");
    assert(score >= 0 && score <= 100, `Protanopia accessibility score: ${score}`);
  }

  // 5. Test Palette & Harmonies
  if (state) {
    const tints = getTints(state.rgba, 5);
    const shades = getShades(state.rgba, 5);
    assert(tints.length === 5, "Generate 5 tints steps");
    assert(shades.length === 5, "Generate 5 shades steps");

    const tailwindPalette = getTailwindPalette(state.rgba);
    assert(Object.keys(tailwindPalette).length === 11, "Generate 11 Tailwind palette steps (50 to 950)");
    
    // 6. Test Blending
    const blended = blendTwoColors(tints[0], shades[0], 0.5, "multiply");
    assert(blended.r !== undefined && blended.g !== undefined, "Blending multiply mode runs");

    // 7. Test Token Exports
    const tailwindSnippet = exportToTailwind(Object.values(tailwindPalette));
    assert(tailwindSnippet.includes("500"), "Export Tailwind config contains midpoint 500 step");
  }

  console.log("=== ALL COLOR ENGINE CORE TESTS PASSED! ===");
}

try {
  runTests();
} catch (e: any) {
  console.error("Test execution failed:", e.message);
  process.exit(1);
}
