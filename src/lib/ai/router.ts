import { selectModelForTask, ModelType, MODELS } from "./models";
import { AI_TOOLS_REGISTRY } from "./registry";

export interface ResolvedRoute {
  provider: "groq" | "ocr" | "clipdrop" | "tts" | "custom";
  modelId: string;
  isStreaming: boolean;
}

/**
 * Resolves the provider, model, and streaming status for a given tool and user preferences.
 */
export function resolveAIRoute(
  toolId: string,
  modelPreference: ModelType = "balanced",
  promptTextLength: number = 0
): ResolvedRoute {
  const tool = AI_TOOLS_REGISTRY[toolId];
  if (!tool) {
    throw new Error(`Unknown tool ID: ${toolId}`);
  }

  // 1. Voice Synthesis (Local TTS)
  if (toolId === "text-to-speech") {
    return {
      provider: "tts",
      modelId: "window-speech-synthesis",
      isStreaming: false
    };
  }

  // 2. OCR Space
  if (toolId === "image-ocr") {
    return {
      provider: "ocr",
      modelId: "ocr-space-v2",
      isStreaming: false
    };
  }

  // 3. Audio Whisper
  if (toolId === "speech-to-text" || toolId === "meeting-notes") {
    // If it's meeting-notes, it requires Whisper first, then Groq. 
    // We route initial phase to Whisper.
    return {
      provider: "groq", // Whisper is hosted on Groq
      modelId: "whisper-large-v3",
      isStreaming: false
    };
  }

  // 4. ClipDrop Background Removal
  if (toolId === "background-remover") {
    return {
      provider: "clipdrop",
      modelId: "clipdrop-bg-remover",
      isStreaming: false
    };
  }

  // 5. Default LLM Generation (Groq)
  const taskComplexity = (toolId === "code-generator" || toolId === "essay-writer" || promptTextLength > 3000)
    ? "complex"
    : "simple";

  const targetModelId = selectModelForTask(taskComplexity, modelPreference);

  return {
    provider: "groq",
    modelId: targetModelId,
    isStreaming: true
  };
}
