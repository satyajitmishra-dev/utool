import { resolveAIRoute } from "./router";
import { formatSystemPrompt, compileUserPrompt } from "./prompts";
import { checkAICredits, consumeAICredits, estimateCreditCost } from "./quota";
import { saveHistoryItem, AIHistoryItem } from "./history";
import { logAIAnalyticsEvent } from "./analytics";
import { readAIStream } from "./stream";
import { extractTextFromImage } from "./ocr";
import { transcribeAudioFile } from "./speech";
import { removeImageBackground } from "./clipdrop";
import { fileValidators } from "./validators";

export interface GenerateOptions {
  toolId: string;
  inputs: Record<string, any>;
  file?: File;
  modelPreference?: "fast" | "balanced" | "smart";
  temperature?: number;
  top_p?: number;
  maxTokens?: number;
  systemPromptOverride?: string;
  onChunk?: (text: string) => void;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

export interface GenerateResult {
  text: string;
  historyId: string;
  creditsUsed: number;
  executionTime: number;
  model: string;
  provider: string;
}

export const AIEngine = {
  /**
   * Master execution pipeline for every AI tool in UTool.
   */
  async generate(options: GenerateOptions): Promise<GenerateResult> {
    const startTime = Date.now();
    const idempotencyKey = crypto.randomUUID();

    // 1. INPUT & FILE VALIDATION
    if (options.file) {
      if (options.toolId === "pdf-summarizer") {
        const check = fileValidators.validatePDF(options.file);
        if (!check.valid) throw new Error(check.error);
      } else if (options.toolId === "image-ocr" || options.toolId === "background-remover") {
        const check = fileValidators.validateImage(options.file);
        if (!check.valid) throw new Error(check.error);
      } else if (options.toolId === "speech-to-text" || options.toolId === "meeting-notes") {
        const check = fileValidators.validateAudio(options.file);
        if (!check.valid) throw new Error(check.error);
      }
    }

    // Prepare file metadata for credit estimation
    let fileMeta: any = undefined;
    if (options.file) {
      fileMeta = {
        size: options.file.size,
        type: options.file.type,
      };
    }

    // 2. CREDIT / QUOTA PRE-FLIGHT CHECK
    const quotaStatus = await checkAICredits(options.toolId, options.inputs, fileMeta);
    if (!quotaStatus.isAvailable) {
      throw new Error(`QUOTA_EXCEEDED: You need ${quotaStatus.totalCost} credits, but you do not have enough.`);
    }

    // 3. RESOLVE AI ROUTE (PROVIDER, MODEL, STREAMING)
    const promptLength = JSON.stringify(options.inputs).length;
    const route = resolveAIRoute(options.toolId, options.modelPreference, promptLength);

    // 4. RETRY LOOP FOR TRANSIENT OUTAGES (up to 3 attempts)
    let attempts = 0;
    const maxAttempts = 3;
    let lastError: any = null;
    let finalResultText = "";
    let finalDuration = 0;

    while (attempts < maxAttempts) {
      if (options.signal?.aborted) {
        throw new Error("Generation cancelled by user.");
      }

      try {
        attempts++;
        const attemptStart = Date.now();

        // 5. PROCESS WORKFLOW STAGES
        if (route.provider === "ocr" && options.file) {
          // Stage A: Extract OCR text
          options.onProgress?.(25);
          const rawText = await extractTextFromImage(options.file, options.inputs.language || "eng", (p) => {
            options.onProgress?.(Math.round(p * 0.7)); // Scale progress to 70%
          });
          
          options.onProgress?.(80);
          // Stage B: Optimize extracted text through Groq
          const systemText = formatSystemPrompt(options.toolId);
          const userPrompt = compileUserPrompt(options.toolId, options.inputs, rawText);
          
          finalResultText = await this._executeLLMStream(
            userPrompt,
            systemText,
            "llama-3.3-70b-versatile",
            options
          );
        }
        else if (options.toolId === "meeting-notes" && options.file) {
          // Stage A: Transcribe audio via Whisper proxy
          options.onProgress?.(30);
          const whisperRes = await transcribeAudioFile(options.file, (p) => {
            options.onProgress?.(Math.round(p * 0.6));
          });
          
          // Update fileMeta duration for accurate credit deduction
          fileMeta = { ...fileMeta, duration: whisperRes.duration };
          
          options.onProgress?.(80);
          // Stage B: Summarize via LLM
          const systemText = formatSystemPrompt(options.toolId);
          const userPrompt = compileUserPrompt(options.toolId, options.inputs, whisperRes.text);
          
          finalResultText = await this._executeLLMStream(
            userPrompt,
            systemText,
            "llama-3.3-70b-versatile",
            options
          );
        }
        else if (options.toolId === "speech-to-text" && options.file) {
          // Direct audio transcription
          options.onProgress?.(50);
          const whisperRes = await transcribeAudioFile(options.file, (p) => {
            options.onProgress?.(p);
          });
          fileMeta = { ...fileMeta, duration: whisperRes.duration };
          finalResultText = whisperRes.text;
          options.onChunk?.(whisperRes.text);
        }
        else if (route.provider === "clipdrop" && options.file) {
          // Image background removal
          options.onProgress?.(50);
          const imgUrl = await removeImageBackground(options.file, (p) => {
            options.onProgress?.(p);
          });
          finalResultText = imgUrl; // Returns processed image Object URL
          options.onChunk?.(imgUrl);
        }
        else {
          // Standard Text Prompt (Groq LLM streaming)
          const systemText = options.systemPromptOverride || formatSystemPrompt(options.toolId);
          const userPrompt = compileUserPrompt(options.toolId, options.inputs);

          finalResultText = await this._executeLLMStream(
            userPrompt,
            systemText,
            route.modelId,
            options
          );
        }

        finalDuration = Date.now() - attemptStart;
        break; // Success! Exit retry loop.
      } catch (err: any) {
        lastError = err;
        console.warn(`[AIEngine Attempt ${attempts} Failed]:`, err.message);
        
        // Don't retry if cancelled by user
        if (options.signal?.aborted || err.message?.includes("cancelled")) {
          throw err;
        }

        // Wait before retrying (exponential backoff)
        if (attempts < maxAttempts) {
          await new Promise(r => setTimeout(r, Math.pow(2, attempts) * 1000));
        }
      }
    }

    if (!finalResultText && lastError) {
      // Map error types for clearer UI alerts
      throw this._mapError(lastError);
    }

    // 6. CALCULATE FINAL DEDUCTIBLE COST
    const finalCost = estimateCreditCost(options.toolId, options.inputs, fileMeta);

    // 7. POST-SUCCESS CONSUMPTION
    const totalTimeMs = Date.now() - startTime;
    let consumeRes = { success: true };
    try {
      consumeRes = await consumeAICredits(options.toolId, finalCost, totalTimeMs, idempotencyKey);
    } catch (err) {
      console.error("[Post-Generation Credit Consumption Failed]:", err);
    }

    // 8. SAVE HISTORY RECORD
    const historyId = crypto.randomUUID();
    const historyItem: AIHistoryItem = {
      id: historyId,
      toolId: options.toolId,
      prompt: options.inputs.topic || options.inputs.text || options.inputs.requirements || options.inputs.subject || "Media Process",
      inputs: options.inputs,
      output: finalResultText,
      timestamp: Date.now(),
      executionTime: totalTimeMs,
      provider: route.provider,
      model: route.modelId,
      creditsUsed: finalCost,
      files: options.file ? [{ name: options.file.name, size: options.file.size, type: options.file.type }] : []
    };
    
    // Non-blocking save
    saveHistoryItem(historyItem).catch(console.error);

    // 9. LOG ANALYTICS EVENT
    logAIAnalyticsEvent({
      toolId: options.toolId,
      success: true,
      executionTime: totalTimeMs,
      provider: route.provider,
      model: route.modelId,
      creditsUsed: finalCost,
      tokensEstimated: Math.round(finalResultText.length / 4)
    });

    options.onProgress?.(100);

    return {
      text: finalResultText,
      historyId,
      creditsUsed: finalCost,
      executionTime: totalTimeMs / 1000,
      model: route.modelId,
      provider: route.provider
    };
  },

  /**
   * Internal streaming invoker
   */
  async _executeLLMStream(
    prompt: string,
    systemPrompt: string,
    modelId: string,
    options: GenerateOptions
  ): Promise<string> {
    const response = await fetch("/api/ai/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        systemPrompt,
        model: modelId,
        temperature: options.temperature,
        top_p: options.top_p,
        max_tokens: options.maxTokens
      }),
      signal: options.signal
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.error || "LLM request failed.");
    }

    let resultText = "";
    await readAIStream(response, {
      onChunk: (chunk) => {
        resultText += chunk;
        options.onChunk?.(chunk);
      },
      onFinish: (full) => {
        resultText = full;
      },
      onError: (err) => {
        throw err;
      },
      signal: options.signal
    });

    return resultText;
  },

  _mapError(err: any): Error {
    const msg = err.message || "";
    if (msg.includes("429") || msg.toLowerCase().includes("rate limit")) {
      return new Error("RATE_LIMITED: You are making too many requests. Please wait a minute and retry.");
    }
    if (msg.includes("503") || msg.toLowerCase().includes("unavailable")) {
      return new Error("PROVIDER_UNAVAILABLE: The AI provider is temporarily offline. We are retrying or switching models.");
    }
    if (msg.includes("QUOTA_EXCEEDED")) {
      return new Error("QUOTA_EXCEEDED: You have exhausted your daily AI request credits. Upgrade to PRO for unlimited generation.");
    }
    if (msg.toLowerCase().includes("network") || msg.toLowerCase().includes("fetch")) {
      return new Error("OFFLINE: Network connection error. Check your internet connection and try again.");
    }
    return err;
  }
};
