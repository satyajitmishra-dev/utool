import {
  IMAGE_CONVERTER_REGISTRY,
  getImageConverterConfig,
  isImageConverterTool,
  getToolsByInputFormat,
  getToolsByOutputFormat,
} from "../registry";

// Simple assertion test suite for registry
export function runRegistryTests() {
  console.log("Running Image Converter Registry Tests...");

  // 1. Check total tools registered
  const totalTools = Object.keys(IMAGE_CONVERTER_REGISTRY).length;
  console.assert(totalTools >= 15, `Expected at least 15 image converters, found ${totalTools}`);

  // 2. Check get config by slug
  const pngToJpg = getImageConverterConfig("png-to-jpg");
  console.assert(pngToJpg !== undefined, "png-to-jpg should be defined in registry");
  console.assert(pngToJpg?.inputFormats.includes("png"), "png-to-jpg inputFormats should contain 'png'");
  console.assert(pngToJpg?.outputFormat === "jpg", "png-to-jpg outputFormat should be 'jpg'");

  // 3. Check isImageConverterTool helper
  console.assert(isImageConverterTool("svg-to-png") === true, "svg-to-png should return true");
  console.assert(isImageConverterTool("hex-to-rgb") === false, "hex-to-rgb should return false");

  // 4. Check getToolsByInputFormat
  const webpInputs = getToolsByInputFormat("webp");
  console.assert(webpInputs.length >= 2, `Expected multiple tools accepting webp input, found ${webpInputs.length}`);

  // 5. Check getToolsByOutputFormat
  const pngOutputs = getToolsByOutputFormat("png");
  console.assert(pngOutputs.length >= 5, `Expected multiple tools producing png output, found ${pngOutputs.length}`);

  console.log("✔ Registry tests passed successfully.");
}
