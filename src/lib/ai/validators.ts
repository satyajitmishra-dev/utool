import { z } from "zod";

export const PROMPT_VALIDATOR = z.string()
  .min(2, "Prompt must be at least 2 characters long.")
  .max(10000, "Prompt exceeds maximum allowed length of 10,000 characters.");

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export const fileValidators = {
  validatePDF(file: File): FileValidationResult {
    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      return { valid: false, error: "Only PDF documents are supported." };
    }
    const MAX_SIZE = 15 * 1024 * 1024; // 15MB
    if (file.size > MAX_SIZE) {
      return { valid: false, error: "PDF file size exceeds 15MB limit." };
    }
    return { valid: true };
  },

  validateImage(file: File): FileValidationResult {
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      return { valid: false, error: "Invalid image format. Supported formats: PNG, JPG, WEBP." };
    }
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      return { valid: false, error: "Image file size exceeds 10MB limit." };
    }
    return { valid: true };
  },

  validateAudio(file: File): FileValidationResult {
    const validTypes = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/m4a", "audio/x-m4a"];
    const ext = file.name.split(".").pop()?.toLowerCase();
    const validExts = ["mp3", "wav", "ogg", "m4a", "webm"];

    if (!validTypes.includes(file.type) && (!ext || !validExts.includes(ext))) {
      return { valid: false, error: "Invalid audio format. Supported formats: MP3, WAV, M4A, OGG, WEBM." };
    }
    const MAX_SIZE = 25 * 1024 * 1024; // 25MB
    if (file.size > MAX_SIZE) {
      return { valid: false, error: "Audio file size exceeds 25MB limit." };
    }
    return { valid: true };
  }
};
