/**
 * Submits an image or PDF to the server-side OCR Space proxy route
 */
export async function extractTextFromImage(
  file: File,
  language: string = "eng",
  onProgress?: (progress: number) => void
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("language", language);

  // Wrap fetch in an XHR if progress tracking is needed, else standard fetch
  if (onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/ai/ocr");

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
              resolve(res.text || "");
            }
          } catch (e) {
            reject(new Error("Failed to parse OCR response."));
          }
        } else {
          reject(new Error(`OCR service failed with status ${xhr.status}`));
        }
      };

      xhr.onerror = () => reject(new Error("Network error during OCR upload."));
      xhr.send(formData);
    });
  }

  const response = await fetch("/api/ai/ocr", {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    const errData = await response.json();
    throw new Error(errData.error || "OCR extraction failed.");
  }

  const data = await response.json();
  return data.text || "";
}
