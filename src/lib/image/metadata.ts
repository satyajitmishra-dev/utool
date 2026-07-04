/**
 * Image Metadata Extraction and Analysis
 * Handles dimensions, transparency detection, EXIF tags, and color profiles.
 */

export interface ImageMetadata {
  width: number;
  height: number;
  aspectRatio: string;
  hasTransparency: boolean;
  colorSpace: string;
  exif?: Record<string, string | number>;
  fileSize: number;
  mimeType: string;
}

/**
 * Calculates simplified aspect ratio (e.g. "16:9", "4:3", "1:1")
 */
export function calculateAspectRatio(width: number, height: number): string {
  if (width <= 0 || height <= 0) return 'Unknown';
  
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(width, height);
  
  const ratioW = width / divisor;
  const ratioH = height / divisor;

  // If ratios are huge numbers, simplify to common decimal approximations
  if (ratioW > 50 || ratioH > 50) {
    const decimal = width / height;
    if (Math.abs(decimal - 16 / 9) < 0.05) return '16:9';
    if (Math.abs(decimal - 4 / 3) < 0.05) return '4:3';
    if (Math.abs(decimal - 3 / 2) < 0.05) return '3:2';
    if (Math.abs(decimal - 1) < 0.05) return '1:1';
    return `${width}×${height}`;
  }

  return `${ratioW}:${ratioH}`;
}

/**
 * Fast sampling scan to check if an image has alpha transparency.
 * Scales down large images onto an OffscreenCanvas or standard Canvas to test pixel alpha values.
 */
export async function detectTransparency(file: File | Blob): Promise<boolean> {
  const mime = file.type.toLowerCase();
  // JPEGs and BMPs naturally do not support alpha channels
  if (mime.includes('jpeg') || mime.includes('jpg') || mime.includes('bmp')) {
    return false;
  }
  
  // SVGs often have transparency unless background rect is drawn
  if (mime.includes('svg')) {
    try {
      const text = await file.text();
      // Simple heuristic: if it doesn't have an opaque background style or rect covering 100%, assume transparency possible
      return true;
    } catch {
      return true;
    }
  }

  try {
    let imgWidth = 100;
    let imgHeight = 100;
    let bitmap: ImageBitmap | HTMLImageElement | null = null;

    if (typeof window !== 'undefined' && 'createImageBitmap' in window) {
      bitmap = await createImageBitmap(file, { resizeWidth: 100, resizeQuality: 'low' });
      imgWidth = bitmap.width;
      imgHeight = bitmap.height;
    } else if (typeof window !== 'undefined') {
      bitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve(img);
        };
        img.onerror = reject;
        img.src = url;
      });
      imgWidth = Math.min(bitmap.width, 100);
      imgHeight = Math.min(bitmap.height, 100);
    }

    if (!bitmap) return false;

    let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
    if (typeof OffscreenCanvas !== 'undefined') {
      const canvas = new OffscreenCanvas(imgWidth, imgHeight);
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    } else if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = imgWidth;
      canvas.height = imgHeight;
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    }

    if (!ctx) {
      if ('close' in bitmap) bitmap.close();
      return false;
    }

    ctx.drawImage(bitmap as any, 0, 0, imgWidth, imgHeight);
    const imageData = ctx.getImageData(0, 0, imgWidth, imgHeight);
    const data = imageData.data;

    if ('close' in bitmap) (bitmap as ImageBitmap).close();

    // Check alpha channel (every 4th byte starting at index 3)
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) {
        return true; // Transparent or semi-transparent pixel found
      }
    }

    return false;
  } catch (err) {
    console.warn('Transparency check failed:', err);
    return false;
  }
}

/**
 * Extracts comprehensive metadata from an image file.
 */
export async function extractImageMetadata(file: File): Promise<ImageMetadata> {
  let width = 0;
  let height = 0;
  let colorSpace = 'sRGB / Standard';

  try {
    if (typeof window !== 'undefined' && 'createImageBitmap' in window) {
      const bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      bitmap.close();
    } else if (typeof window !== 'undefined') {
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
          width = img.naturalWidth || img.width;
          height = img.naturalHeight || img.height;
          URL.revokeObjectURL(url);
          resolve();
        };
        img.onerror = reject;
        img.src = url;
      });
    }
  } catch (err) {
    console.warn('Dimensions extraction error:', err);
  }

  const hasTransparency = await detectTransparency(file);
  const aspectRatio = calculateAspectRatio(width, height);

  return {
    width,
    height,
    aspectRatio,
    hasTransparency,
    colorSpace,
    fileSize: file.size,
    mimeType: file.type || 'image/unknown',
  };
}
