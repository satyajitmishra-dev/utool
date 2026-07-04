/**
 * Calls the server-side Clipdrop proxy route to remove the background of an image.
 * Returns the Object URL of the processed transparent PNG image.
 */
export async function removeImageBackground(
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  if (onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/ai/clipdrop");
      xhr.responseType = "blob";

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const blob = xhr.response as Blob;
          resolve(URL.createObjectURL(blob));
        } else {
          reject(new Error(`Clipdrop background removal failed: status ${xhr.status}`));
        }
      };

      xhr.onerror = () => reject(new Error("Network error during image upload."));
      xhr.send(formData);
    });
  }

  const response = await fetch("/api/ai/clipdrop", {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({ error: "Background removal failed." }));
    throw new Error(errData.error || "Background removal failed.");
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
}
