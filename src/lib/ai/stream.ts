/**
 * Reads a SSE stream from a Response and calls callbacks as chunks arrive.
 */
export async function readAIStream(
  response: Response,
  options: {
    onChunk: (chunk: string) => void;
    onFinish: (fullText: string) => void;
    onError: (err: any) => void;
    signal?: AbortSignal;
  }
): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) {
    options.onError(new Error("Response body is not readable."));
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";

  try {
    while (true) {
      if (options.signal?.aborted) {
        await reader.cancel();
        options.onFinish(fullText);
        return;
      }

      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      const chunkText = decoder.decode(value, { stream: true });
      buffer += chunkText;

      const lines = buffer.split("\n");
      // Keep the last partial line in the buffer
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith("data:")) {
          const rawData = trimmed.slice(5).trim();
          
          if (rawData === "[DONE]") {
            continue;
          }

          try {
            const parsed = JSON.parse(rawData);
            const content = parsed.choices?.[0]?.delta?.content || "";
            if (content) {
              fullText += content;
              options.onChunk(content);
            }
          } catch (e) {
            // Chunk was partial, wait for more data
          }
        }
      }
    }

    // Process any remaining data in the buffer
    if (buffer && buffer.startsWith("data:")) {
      try {
        const rawData = buffer.slice(5).trim();
        if (rawData !== "[DONE]") {
          const parsed = JSON.parse(rawData);
          const content = parsed.choices?.[0]?.delta?.content || "";
          if (content) {
            fullText += content;
            options.onChunk(content);
          }
        }
      } catch (e) {}
    }

    options.onFinish(fullText);
  } catch (err) {
    if (options.signal?.aborted) {
      options.onFinish(fullText);
    } else {
      options.onError(err);
    }
  } finally {
    reader.releaseLock();
  }
}
