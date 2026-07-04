/**
 * Text-to-Speech (TTS) engine using window.speechSynthesis
 */
export interface TTSPlayOptions {
  voiceName?: string;
  speed?: number;
  pitch?: number;
  volume?: number;
  onBoundary?: (event: SpeechSynthesisEvent) => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

export const tts = {
  getVoices(): SpeechSynthesisVoice[] {
    if (typeof window === "undefined" || !window.speechSynthesis) return [];
    return window.speechSynthesis.getVoices();
  },

  speak(text: string, options: TTSPlayOptions = {}): SpeechSynthesisUtterance | null {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      options.onError?.(new Error("Speech synthesis not supported in this browser."));
      return null;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    if (options.voiceName) {
      const voices = this.getVoices();
      const voice = voices.find(v => v.name === options.voiceName);
      if (voice) utterance.voice = voice;
    }

    utterance.rate = options.speed ?? 1;
    utterance.pitch = options.pitch ?? 1;
    utterance.volume = options.volume ?? 1;

    if (options.onBoundary) utterance.onboundary = options.onBoundary;
    if (options.onEnd) utterance.onend = options.onEnd;
    
    utterance.onerror = (e) => {
      if (e.error !== "interrupted") {
        options.onError?.(e);
      }
    };

    window.speechSynthesis.speak(utterance);
    return utterance;
  },

  pause() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.pause();
    }
  },

  resume() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.resume();
    }
  },

  stop() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }
};

/**
 * Speech-to-Text (STT) Whisper client proxy
 */
export async function transcribeAudioFile(
  file: File,
  onProgress?: (progress: number) => void
): Promise<{ text: string; segments: any[]; duration: number }> {
  const formData = new FormData();
  formData.append("file", file);

  if (onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/ai/whisper");

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const res = JSON.parse(xhr.responseText);
            if (res.error) {
              reject(new Error(res.error));
            } else {
              resolve({
                text: res.text || "",
                segments: res.segments || [],
                duration: res.duration || 0
              });
            }
          } catch (e) {
            reject(new Error("Failed to parse transcription response."));
          }
        } else {
          reject(new Error(`Whisper transcription failed with status ${xhr.status}`));
        }
      };

      xhr.onerror = () => reject(new Error("Network error during Whisper upload."));
      xhr.send(formData);
    });
  }

  const response = await fetch("/api/ai/whisper", {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    const errData = await response.json();
    throw new Error(errData.error || "Audio transcription failed.");
  }

  return response.json();
}
