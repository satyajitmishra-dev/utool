export interface AIModel {
  id: string;
  name: string;
  provider: "groq" | "ocr" | "clipdrop" | "tts" | "custom";
  description: string;
  tier: "free" | "pro";
  maxTokens: number;
  speed: "fast" | "moderate" | "smart";
  costMultiplier: number;
}

export const MODELS: Record<string, AIModel> = {
  "llama-3.1-8b-instant": {
    id: "llama-3.1-8b-instant",
    name: "Llama 3.1 8B (Fast)",
    provider: "groq",
    description: "Highly optimized model for quick text operations and grammar checks.",
    tier: "free",
    maxTokens: 8192,
    speed: "fast",
    costMultiplier: 1,
  },
  "llama-3.3-70b-versatile": {
    id: "llama-3.3-70b-versatile",
    name: "Llama 3.3 70B (Smart)",
    provider: "groq",
    description: "Advanced reasoning model for complex essays, code generation, and deep analysis.",
    tier: "pro",
    maxTokens: 8192,
    speed: "smart",
    costMultiplier: 2,
  },
  "whisper-large-v3": {
    id: "whisper-large-v3",
    name: "Whisper Large v3 (Audio)",
    provider: "groq",
    description: "State-of-the-art multilingual audio transcription.",
    tier: "free",
    maxTokens: 4096,
    speed: "moderate",
    costMultiplier: 1,
  },
  "ocr-space-v2": {
    id: "ocr-space-v2",
    name: "OCR Space v2",
    provider: "ocr",
    description: "High-accuracy client-server OCR engine for images and PDFs.",
    tier: "free",
    maxTokens: 4096,
    speed: "moderate",
    costMultiplier: 1,
  },
  "clipdrop-bg-remover": {
    id: "clipdrop-bg-remover",
    name: "ClipDrop Background Remover",
    provider: "clipdrop",
    description: "AI-driven image background extraction.",
    tier: "free",
    maxTokens: 0,
    speed: "fast",
    costMultiplier: 1.5,
  },
  "window-speech-synthesis": {
    id: "window-speech-synthesis",
    name: "Web Speech Synthesis",
    provider: "tts",
    description: "Local browser speech synthesis engine.",
    tier: "free",
    maxTokens: 0,
    speed: "fast",
    costMultiplier: 0,
  }
};

export type ModelType = "fast" | "balanced" | "smart";

export function selectModelForTask(taskComplexity: "simple" | "complex" | "media", selection: ModelType): string {
  if (taskComplexity === "media") {
    return "llama-3.3-70b-versatile";
  }
  
  switch (selection) {
    case "fast":
      return "llama-3.1-8b-instant";
    case "smart":
      return "llama-3.3-70b-versatile";
    case "balanced":
    default:
      return taskComplexity === "complex" ? "llama-3.3-70b-versatile" : "llama-3.1-8b-instant";
  }
}
