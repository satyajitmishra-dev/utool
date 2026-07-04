import { ImageConverterConfig } from './registry';
import { processInWorker, ImageWorkerJob } from './worker';

export interface ImageConversionOptions {
  quality?: number;         // 0.1 to 1.0 (defaults to registry preset or 0.85)
  backgroundColor?: string; // Hex color for transparent areas (defaults to #FFFFFF for JPG)
  resolutionScale?: number; // For SVG scaling: 1, 2, 3, 4
  customWidth?: number;     // Override target width
  customHeight?: number;    // Override target height
  rotateDegrees?: number;   // 0, 90, 180, 270
  removeMetadata?: boolean; // Defaults to true for privacy
}

export interface ImageConversionResult {
  blob: Blob;
  format: string;
  originalSize: number;
  convertedSize: number;
  width: number;
  height: number;
  processingTimeMs: number;
}

/**
 * Loads an image File/Blob into an HTMLImageElement as a reliable fallback.
 */
function loadImageFallback(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image file on main thread.'));
    };
    img.src = url;
  });
}

/**
 * Single Reusable Image Converter Engine
 * Powers all current and future image converters in UTool.
 */
export async function convertImage(
  file: File | Blob,
  config: ImageConverterConfig,
  options: ImageConversionOptions = {}
): Promise<ImageConversionResult> {
  const startTime = performance.now();
  const originalSize = file.size;

  // 1. Determine target MIME type
  let targetMimeType = 'image/png';
  const outFmt = config.outputFormat.toLowerCase();
  if (outFmt === 'jpg' || outFmt === 'jpeg') {
    targetMimeType = 'image/jpeg';
  } else if (outFmt === 'webp') {
    targetMimeType = 'image/webp';
  } else if (outFmt === 'png') {
    targetMimeType = 'image/png';
  } else {
    targetMimeType = `image/${outFmt}`;
  }

  // 2. Resolve default options
  const quality = options.quality !== undefined ? options.quality : (config.settingsSchema?.defaultQuality || 0.85);
  const bgColor = options.backgroundColor || config.settingsSchema?.defaultBgColor || (targetMimeType === 'image/jpeg' ? '#FFFFFF' : 'transparent');
  const rotate = options.rotateDegrees || 0;
  const scale = options.resolutionScale || config.settingsSchema?.defaultScale || 1;

  // 3. Decode dimensions and bitmap
  let originalWidth = 0;
  let originalHeight = 0;
  let bitmap: ImageBitmap | null = null;
  let imgFallback: HTMLImageElement | null = null;

  const isSvg = file.type.includes('svg') || config.inputFormats.includes('svg');

  if (typeof window !== 'undefined' && 'createImageBitmap' in window && !isSvg) {
    try {
      bitmap = await createImageBitmap(file);
      originalWidth = bitmap.width;
      originalHeight = bitmap.height;
    } catch (err) {
      console.warn('createImageBitmap failed, falling back to Image element:', err);
    }
  }

  if (!bitmap) {
    imgFallback = await loadImageFallback(file);
    originalWidth = imgFallback.naturalWidth || imgFallback.width;
    originalHeight = imgFallback.naturalHeight || imgFallback.height;
  }

  if (originalWidth === 0 || originalHeight === 0) {
    if (bitmap && 'close' in bitmap) bitmap.close();
    throw new Error('Unable to determine image dimensions. Image may be empty or corrupted.');
  }

  // 4. Calculate target dimensions
  let targetWidth = originalWidth;
  let targetHeight = originalHeight;

  if (isSvg && scale !== 1) {
    targetWidth = Math.round(originalWidth * scale);
    targetHeight = Math.round(originalHeight * scale);
  } else if (options.customWidth && options.customHeight) {
    targetWidth = Math.round(options.customWidth);
    targetHeight = Math.round(options.customHeight);
  } else if (options.customWidth) {
    const ratio = originalHeight / originalWidth;
    targetWidth = Math.round(options.customWidth);
    targetHeight = Math.round(targetWidth * ratio);
  } else if (options.customHeight) {
    const ratio = originalWidth / originalHeight;
    targetHeight = Math.round(options.customHeight);
    targetWidth = Math.round(targetHeight * ratio);
  }

  // Swap dimensions if rotating 90 or 270 degrees
  const is90or270 = rotate === 90 || rotate === 270 || rotate === -90 || rotate === -270;
  const finalWidth = is90or270 ? targetHeight : targetWidth;
  const finalHeight = is90or270 ? targetWidth : targetHeight;

  // 5. Attempt background Web Worker processing first (for non-SVG raster images)
  if (!isSvg && bitmap) {
    const jobId = `job_${Date.now()}_${Math.random()}`;
    const workerJob: ImageWorkerJob = {
      id: jobId,
      blob: file,
      targetWidth: finalWidth,
      targetHeight: finalHeight,
      targetMimeType,
      quality,
      backgroundColor: bgColor === 'transparent' ? undefined : bgColor,
      rotateDegrees: rotate,
    };

    const workerBlob = await processInWorker(workerJob);
    if (workerBlob) {
      if ('close' in bitmap) bitmap.close();
      const endTime = performance.now();
      return {
        blob: workerBlob,
        format: config.outputFormat.toUpperCase(),
        originalSize,
        convertedSize: workerBlob.size,
        width: finalWidth,
        height: finalHeight,
        processingTimeMs: Math.round(endTime - startTime),
      };
    }
  }

  // 6. Main Thread Canvas Fallback (Reliable for SVGs, fallback for raster)
  let canvas: HTMLCanvasElement | OffscreenCanvas;
  let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;

  if (typeof OffscreenCanvas !== 'undefined') {
    canvas = new OffscreenCanvas(finalWidth, finalHeight);
    ctx = canvas.getContext('2d', { alpha: !targetMimeType.includes('jpeg') });
  } else if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
    canvas.width = finalWidth;
    canvas.height = finalHeight;
    ctx = canvas.getContext('2d', { alpha: !targetMimeType.includes('jpeg') });
  } else {
    if (bitmap && 'close' in bitmap) bitmap.close();
    throw new Error('Canvas rendering is not supported in this environment.');
  }

  if (!ctx) {
    if (bitmap && 'close' in bitmap) bitmap.close();
    throw new Error('Could not acquire 2D canvas context.');
  }

  // Paint solid background color when explicitly set (handles SVG→PNG with bg, any format→JPG, etc.)
  const shouldFillBg = bgColor && bgColor !== 'transparent';
  if (shouldFillBg) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, finalWidth, finalHeight);
  } else if (targetMimeType === 'image/jpeg') {
    // JPEG always needs a solid background since it doesn't support transparency
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, finalWidth, finalHeight);
  }

  ctx.save();
  if (rotate === 90 || rotate === -270) {
    ctx.translate(finalWidth, 0);
    ctx.rotate(Math.PI / 2);
  } else if (rotate === 180 || rotate === -180) {
    ctx.translate(finalWidth, finalHeight);
    ctx.rotate(Math.PI);
  } else if (rotate === 270 || rotate === -90) {
    ctx.translate(0, finalHeight);
    ctx.rotate(-Math.PI / 2);
  }

  const drawW = is90or270 ? finalHeight : finalWidth;
  const drawH = is90or270 ? finalWidth : finalHeight;

  if (bitmap) {
    ctx.drawImage(bitmap as any, 0, 0, drawW, drawH);
    if ('close' in bitmap) bitmap.close();
  } else if (imgFallback) {
    ctx.drawImage(imgFallback, 0, 0, drawW, drawH);
  }
  ctx.restore();

  // 7. Encode to target Blob
  let outputBlob: Blob | null = null;
  if ('convertToBlob' in canvas) {
    outputBlob = await (canvas as OffscreenCanvas).convertToBlob({
      type: targetMimeType,
      quality: quality,
    });
  } else if ('toBlob' in canvas) {
    outputBlob = await new Promise<Blob | null>((resolve) => {
      (canvas as HTMLCanvasElement).toBlob(
        (blob) => resolve(blob),
        targetMimeType,
        quality
      );
    });
  }

  // Explicit memory cleanup
  if (typeof document !== 'undefined' && canvas instanceof HTMLCanvasElement) {
    canvas.width = 0;
    canvas.height = 0;
  }

  if (!outputBlob) {
    throw new Error(`Failed to encode canvas to ${targetMimeType}. Format may not be supported by this browser.`);
  }

  const endTime = performance.now();
  return {
    blob: outputBlob,
    format: config.outputFormat.toUpperCase(),
    originalSize,
    convertedSize: outputBlob.size,
    width: finalWidth,
    height: finalHeight,
    processingTimeMs: Math.round(endTime - startTime),
  };
}
