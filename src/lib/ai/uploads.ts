export interface AIUploadedFileMeta {
  name: string;
  size: number;
  type: string;
  extension: string;
  objectUrl: string;
  pages?: number;
  duration?: number;
}

/**
 * Generates local file metadata and object URLs for previews.
 */
export async function processUploadedFile(file: File): Promise<AIUploadedFileMeta> {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  const objectUrl = URL.createObjectURL(file);

  const meta: AIUploadedFileMeta = {
    name: file.name,
    size: file.size,
    type: file.type,
    extension,
    objectUrl
  };

  // Check if it's a PDF to estimate pages based on file size if parsing isn't executed
  if (extension === "pdf") {
    // Basic heuristics: average 100KB per page
    meta.pages = Math.max(1, Math.ceil(file.size / (100 * 1024)));
  }

  // Check if it's audio to estimate duration based on file size if browser doesn't load it
  if (file.type.startsWith("audio/")) {
    try {
      const audio = new Audio(objectUrl);
      await new Promise<void>((resolve) => {
        audio.onloadedmetadata = () => {
          meta.duration = audio.duration;
          resolve();
        };
        // Timeout in case loading metadata hangs
        setTimeout(resolve, 1000);
      });
    } catch (_) {
      // Fallback: estimate based on typical MP3 size (approx 1MB per minute)
      meta.duration = Math.max(10, Math.ceil(file.size / (16 * 1024)));
    }
  }

  return meta;
}

/**
 * Free resources allocated by Object URLs
 */
export function revokeUploadedFile(meta: AIUploadedFileMeta): void {
  if (meta.objectUrl) {
    URL.revokeObjectURL(meta.objectUrl);
  }
}
