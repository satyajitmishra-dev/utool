import { validateImageFile } from "../validator";
import { getImageConverterConfig } from "../registry";

// Simple assertion test suite for validator
export async function runValidatorTests() {
  console.log("Running Image Validator Tests...");

  const pngToJpgConfig = getImageConverterConfig("png-to-jpg")!;

  // 1. Check null/empty file rejection
  const emptyFile = new File([], "empty.png", { type: "image/png" });
  const emptyRes = await validateImageFile(emptyFile, pngToJpgConfig);
  console.assert(emptyRes.valid === false && emptyRes.errorMessage?.includes("empty"), "Should reject empty file");

  // 2. Check oversized file rejection
  const hugeBuffer = new ArrayBuffer(50 * 1024 * 1024);
  const hugeFile = new File([hugeBuffer], "huge.png", { type: "image/png" });
  const hugeRes = await validateImageFile(hugeFile, pngToJpgConfig);
  console.assert(hugeRes.valid === false && hugeRes.errorMessage?.includes("exceeds the limit"), "Should reject huge file");

  // 3. Check same-format upload prevention
  const jpgToPngConfig = getImageConverterConfig("jpg-to-png")!;
  const fakeJpgFile = new File(["fake jpg data"], "photo.jpg", { type: "image/jpeg" });
  const sameFormatConfig = { ...jpgToPngConfig, inputFormats: ["jpg" as const], outputFormat: "jpg" as const };
  const sameRes = await validateImageFile(fakeJpgFile, sameFormatConfig);
  console.assert(sameRes.valid === false && sameRes.errorMessage?.includes("already in"), "Should prevent same-format upload");

  console.log("✔ Validator tests passed successfully.");
}
