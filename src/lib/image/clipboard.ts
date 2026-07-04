/**
 * Clipboard Utilities for Converted Images
 */

/**
 * Copies a Blob image directly to the system clipboard using the modern Clipboard API.
 * Automatically transcodes non-PNG images to PNG if required by browser security restrictions.
 */
export async function copyImageToClipboard(blob: Blob): Promise<boolean> {
  if (typeof window === 'undefined' || !navigator.clipboard || !navigator.clipboard.write) {
    throw new Error('System clipboard access is not supported in this browser.');
  }

  try {
    // Try copying directly first
    const item = new ClipboardItem({ [blob.type]: blob });
    await navigator.clipboard.write([item]);
    return true;
  } catch (err) {
    // Many browsers (like Safari/Firefox) strictly only permit 'image/png' in ClipboardItem.
    // If copying JPEG or WebP fails, convert to PNG in-memory and copy that.
    if (blob.type !== 'image/png') {
      try {
        const pngBlob = await convertBlobToPng(blob);
        const item = new ClipboardItem({ 'image/png': pngBlob });
        await navigator.clipboard.write([item]);
        return true;
      } catch (fallbackErr) {
        console.warn('Fallback PNG clipboard copy failed:', fallbackErr);
        throw new Error('Failed to copy image to clipboard. Format may not be permitted by browser settings.');
      }
    }
    throw err;
  }
}

/**
 * Helper to quickly transcode any image blob to PNG on an offscreen canvas for clipboard pasting.
 */
async function convertBlobToPng(blob: Blob): Promise<Blob> {
  let bitmap: ImageBitmap | HTMLImageElement | null = null;
  if ('createImageBitmap' in window) {
    bitmap = await createImageBitmap(blob);
  } else {
    bitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(blob);
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  const width = bitmap.width;
  const height = bitmap.height;

  let canvas: HTMLCanvasElement | OffscreenCanvas;
  let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;

  if (typeof OffscreenCanvas !== 'undefined') {
    canvas = new OffscreenCanvas(width, height);
    ctx = canvas.getContext('2d');
  } else {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    ctx = canvas.getContext('2d');
  }

  if (!ctx) throw new Error('Could not get canvas context for clipboard conversion.');
  ctx.drawImage(bitmap as any, 0, 0, width, height);

  if ('close' in bitmap) (bitmap as ImageBitmap).close();

  if ('convertToBlob' in canvas) {
    return (canvas as OffscreenCanvas).convertToBlob({ type: 'image/png' });
  } else {
    return new Promise<Blob>((resolve, reject) => {
      (canvas as HTMLCanvasElement).toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
    });
  }
}
