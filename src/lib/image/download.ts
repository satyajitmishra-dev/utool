/**
 * Download Utilities for Image Conversion Results
 */

/**
 * Triggers a browser download for a Blob with the given filename.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  if (typeof window === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Creates a ZIP archive containing multiple converted Blobs and triggers download.
 */
export async function downloadBatchZip(
  items: { blob: Blob; filename: string }[],
  zipFilename: string = 'utool-converted-images.zip'
): Promise<void> {
  if (items.length === 0) return;
  
  if (items.length === 1) {
    downloadBlob(items[0].blob, items[0].filename);
    return;
  }

  try {
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();

    items.forEach((item) => {
      zip.file(item.filename, item.blob);
    });

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, zipFilename);
  } catch (err) {
    console.error('Failed to generate ZIP archive:', err);
    throw new Error('Could not generate ZIP file for download. Please download items individually.');
  }
}

/**
 * Downloads a side-by-side comparison image of original vs converted file on a single canvas.
 */
export async function downloadComparisonImage(
  originalFile: File | Blob,
  convertedBlob: Blob,
  filename: string = 'comparison.png'
): Promise<void> {
  if (typeof window === 'undefined') return;

  const loadImg = (b: Blob): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(b);
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = reject;
      img.src = url;
    });
  };

  const [origImg, convImg] = await Promise.all([loadImg(originalFile), loadImg(convertedBlob)]);

  const width = origImg.width + convImg.width;
  const height = Math.max(origImg.height, convImg.height);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context for comparison.');

  // Draw checkerboard background for transparent png areas
  ctx.fillStyle = '#f0f0f0';
  ctx.fillRect(0, 0, width, height);

  ctx.drawImage(origImg, 0, 0);
  ctx.drawImage(convImg, origImg.width, 0);

  // Draw dividing line
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(origImg.width, 0);
  ctx.lineTo(origImg.width, height);
  ctx.stroke();

  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, filename);
  }, 'image/png');
}
