// src/lib/color/registry.ts

export interface ColorToolConfig {
  slug: string;
  name: string;
  description: string;
  iconTag: string;
  formula: string;
  inputs: {
    type: "single-color" | "two-colors" | "multi-color" | "gradient" | "harmony" | "shades";
    primarySpace?: "hex" | "rgb" | "hsl" | "cmyk" | "lab" | "oklch";
  };
  faqs: Array<{ question: string; answer: string }>;
}

export const COLOR_TOOLS_REGISTRY: Record<string, ColorToolConfig> = {
  "hex-to-rgb": {
    slug: "hex-to-rgb",
    name: "Hex to RGB Converter",
    description: "Convert hexadecimal web colors to RGB coordinates instantly.",
    iconTag: "Sliders",
    formula: "Hex codes map pairs of characters representing Red, Green, and Blue in base 16. E.g., #FF5733 translates to R: 0xFF (255), G: 0x57 (87), B: 0x33 (51).",
    inputs: { type: "single-color", primarySpace: "hex" },
    faqs: [
      { question: "What is a HEX color code?", answer: "A hexadecimal color code is a 6- or 8-character string representing a color's red, green, and blue components in base 16." },
      { question: "How does the Hex to RGB conversion work?", answer: "Each channel (Red, Green, Blue) is extracted from the Hex string (two characters per channel) and parsed as a hexadecimal integer to base 10 (0 to 255)." }
    ]
  },
  "rgb-to-hex": {
    slug: "rgb-to-hex",
    name: "RGB to Hex Converter",
    description: "Convert RGB values into standard CSS hexadecimal codes.",
    iconTag: "Sliders",
    formula: "Each channel (Red, Green, Blue) from 0 to 255 is converted into a 2-digit hexadecimal string (base 16). They are joined together with a '#' prefix.",
    inputs: { type: "single-color", primarySpace: "rgb" },
    faqs: [
      { question: "What is RGB?", answer: "RGB stands for Red, Green, and Blue. It is an additive color model representing the intensity of each primary color from 0 to 255." },
      { question: "How does RGB to Hex work?", answer: "By converting the decimal values of Red, Green, and Blue to hexadecimal values, and padding them with a leading zero if necessary." }
    ]
  },
  "hex-to-hsl": {
    slug: "hex-to-hsl",
    name: "Hex to HSL Converter",
    description: "Convert hex color strings to Hue, Saturation, Lightness profiles.",
    iconTag: "Sliders",
    formula: "Hex is first converted to RGB. Then, Lightness (L) is calculated as (max + min) / 2. Saturation (S) depends on L, and Hue (H) is calculated based on which channel is maximum.",
    inputs: { type: "single-color", primarySpace: "hex" },
    faqs: [
      { question: "What does HSL stand for?", answer: "HSL stands for Hue (0-360 degrees), Saturation (0-100%), and Lightness (0-100%)." },
      { question: "Why is HSL useful for designers?", answer: "HSL represents colors in a way that matches human perception, making it easier to adjust brightness or saturation than HEX or RGB." }
    ]
  },
  "hsl-to-hex": {
    slug: "hsl-to-hex",
    name: "HSL to Hex Converter",
    description: "Convert HSL values into web-ready hexadecimal CSS strings.",
    iconTag: "Sliders",
    formula: "Hue, Saturation, and Lightness are mapped back into RGB using custom fractional scaling parameters. Once RGB values are obtained, they are converted to HEX.",
    inputs: { type: "single-color", primarySpace: "hsl" },
    faqs: [
      { question: "How do I convert HSL to Hex?", answer: "Use the Hue to calculate RGB components, then multiply them by 255, clamp them, and format the hexadecimal string." }
    ]
  },
  "cmyk-to-rgb": {
    slug: "cmyk-to-rgb",
    name: "CMYK to RGB Converter",
    description: "Convert print-centric CMYK values to screen RGB vectors.",
    iconTag: "Sliders",
    formula: "R = 255 * (1 - C) * (1 - K), G = 255 * (1 - M) * (1 - K), B = 255 * (1 - Y) * (1 - K).",
    inputs: { type: "single-color", primarySpace: "cmyk" },
    faqs: [
      { question: "What is CMYK?", answer: "CMYK is a subtractive color model used in color printing. It stands for Cyan, Magenta, Yellow, and Key (Black)." },
      { question: "Why do printed colors differ from screens?", answer: "Screens emit light (RGB additive), while paper absorbs light (CMYK subtractive). The gamuts differ, causing differences." }
    ]
  },
  "rgb-to-cmyk": {
    slug: "rgb-to-cmyk",
    name: "RGB to CMYK Converter",
    description: "Convert RGB colors into standard CMYK printing codes.",
    iconTag: "Sliders",
    formula: "K = 1 - max(R', G', B'), C = (1 - R' - K) / (1 - K), M = (1 - G' - K) / (1 - K), Y = (1 - B' - K) / (1 - K), where R', G', B' are normalized to 0-1.",
    inputs: { type: "single-color", primarySpace: "rgb" },
    faqs: [
      { question: "How is Key (Black) calculated in CMYK?", answer: "Key (Black) is calculated by subtracting the highest value of Red, Green, or Blue from 1." }
    ]
  },
  "contrast-checker": {
    slug: "contrast-checker",
    name: "WCAG Color Contrast Checker",
    description: "Verify contrast ratios of text, icons, and UI components to pass WCAG 2.1 AA/AAA compliance.",
    iconTag: "CheckCircle",
    formula: "Contrast = (L1 + 0.05) / (L2 + 0.05), where L1 and L2 are the relative luminances of the lighter and darker color, respectively.",
    inputs: { type: "two-colors" },
    faqs: [
      { question: "What are WCAG contrast requirements?", answer: "AA requires a ratio of 4.5:1 for normal text and 3:1 for large text. AAA requires 7:1 for normal and 4.5:1 for large text." },
      { question: "What counts as large text?", answer: "Text that is 18pt (24px) or larger, or 14pt (18.66px) and bold." }
    ]
  },
  "wcag-contrast-checker": {
    slug: "wcag-contrast-checker",
    name: "WCAG Color Contrast Checker",
    description: "Verify contrast ratios of text, icons, and UI components to pass WCAG 2.1 AA/AAA compliance.",
    iconTag: "CheckCircle",
    formula: "Contrast = (L1 + 0.05) / (L2 + 0.05), where L1 and L2 are the relative luminances of the lighter and darker color, respectively.",
    inputs: { type: "two-colors" },
    faqs: [
      { question: "What are WCAG contrast requirements?", answer: "AA requires a ratio of 4.5:1 for normal text and 3:1 for large text. AAA requires 7:1 for normal and 4.5:1 for large text." }
    ]
  },
  "color-blender": {
    slug: "color-blender",
    name: "Color Blender",
    description: "Blend multiple colors together using different math modes.",
    iconTag: "Layers",
    formula: "Blends color channels based on weights and mathematical formulas (Normal, Multiply, Screen, Overlay, Soft Light, Hard Light, Darken, Lighten, Difference).",
    inputs: { type: "multi-color" },
    faqs: [
      { question: "What is color blending?", answer: "Blending mixes two or more colors to produce transition steps or overlays, mimicking paint mixing or digital blend modes." }
    ]
  },
  "shade-generator": {
    slug: "shade-generator",
    name: "Color Shade Generator",
    description: "Generate tints, shades, tones, and opacity variants for any base color.",
    iconTag: "Grid",
    formula: "Tints add White. Shades add Black. Tones add Gray. Tailwind scale adjusts HSL lightness values systematically from 50 to 950.",
    inputs: { type: "shades" },
    faqs: [
      { question: "What is the difference between tints, shades, and tones?", answer: "A tint is a color mixed with white, a shade is mixed with black, and a tone is mixed with gray." }
    ]
  },
  "color-shade-generator": {
    slug: "color-shade-generator",
    name: "Color Shade Generator",
    description: "Generate tints, shades, tones, and opacity variants for any base color.",
    iconTag: "Grid",
    formula: "Tints add White. Shades add Black. Tones add Gray. Tailwind scale adjusts HSL lightness values systematically from 50 to 950.",
    inputs: { type: "shades" },
    faqs: [
      { question: "What is the difference between tints, shades, and tones?", answer: "A tint is a color mixed with white, a shade is mixed with black, and a tone is mixed with gray." }
    ]
  },
  "color-blindness-simulator": {
    slug: "color-blindness-simulator",
    name: "Color Blindness Simulator",
    description: "Preview how colors look to people with Protanopia, Deuteranopia, Tritanopia, and Achromatopsia.",
    iconTag: "Eye",
    formula: "Converts sRGB to linear, applies matrix projections onto color deficiency planes in LMS space, and converts back to sRGB.",
    inputs: { type: "single-color" },
    faqs: [
      { question: "What is Daltonization?", answer: "Daltonization is an algorithm that simulates and corrects colors for color deficiency, helping to highlight differences." }
    ]
  }
};

export function getColorToolConfig(slug: string): ColorToolConfig {
  const normSlug = slug.toLowerCase();
  return COLOR_TOOLS_REGISTRY[normSlug] || {
    slug: normSlug,
    name: "Color Tool",
    description: "Enterprise color processing workspace.",
    iconTag: "Sliders",
    formula: "Standard conversion formulas between color spaces.",
    inputs: { type: "single-color", primarySpace: "hex" },
    faqs: []
  };
}
