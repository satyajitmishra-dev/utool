/**
 * Background OffscreenCanvas Web Worker for non-blocking image processing.
 * Prevents UI freezing during large batch conversions or high-resolution rendering.
 */

export interface ImageWorkerJob {
  id: string;
  bitmap?: ImageBitmap; // Transferred bitmap
  blob?: Blob;          // Or fallback blob
  targetWidth: number;
  targetHeight: number;
  targetMimeType: string;
  quality: number;
  backgroundColor?: string;
  rotateDegrees?: number;
}

export interface ImageWorkerResult {
  id: string;
  success: boolean;
  blob?: Blob;
  error?: string;
}

const workerScript = `
  self.onmessage = async function(e) {
    const job = e.data;
    try {
      let bitmap = job.bitmap;
      if (!bitmap && job.blob) {
        bitmap = await createImageBitmap(job.blob);
      }
      if (!bitmap) {
        throw new Error("No valid image data provided to worker.");
      }

      const rotate = job.rotateDegrees || 0;
      const is90or270 = rotate === 90 || rotate === 270 || rotate === -90 || rotate === -270;
      
      const width = job.targetWidth;
      const height = job.targetHeight;

      if (typeof OffscreenCanvas === 'undefined') {
        throw new Error("OffscreenCanvas is not supported in this environment.");
      }

      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d', { alpha: !job.targetMimeType.includes('jpeg') });
      
      if (!ctx) {
        throw new Error("Failed to get 2D rendering context.");
      }

      // If converting to JPEG or solid background requested, paint background first
      if (job.backgroundColor || job.targetMimeType === 'image/jpeg' || job.targetMimeType === 'image/jpg') {
        ctx.fillStyle = job.backgroundColor || '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }

      ctx.save();
      if (rotate === 90 || rotate === -270) {
        ctx.translate(width, 0);
        ctx.rotate(Math.PI / 2);
      } else if (rotate === 180 || rotate === -180) {
        ctx.translate(width, height);
        ctx.rotate(Math.PI);
      } else if (rotate === 270 || rotate === -90) {
        ctx.translate(0, height);
        ctx.rotate(-Math.PI / 2);
      }
      
      const drawW = is90or270 ? height : width;
      const drawH = is90or270 ? width : height;
      
      ctx.drawImage(bitmap, 0, 0, drawW, drawH);
      ctx.restore();

      const quality = job.quality !== undefined ? job.quality : 0.85;
      const outputBlob = await canvas.convertToBlob({
        type: job.targetMimeType,
        quality: quality
      });

      if ('close' in bitmap) bitmap.close();

      self.postMessage({ id: job.id, success: true, blob: outputBlob });
    } catch (err) {
      self.postMessage({ id: job.id, success: false, error: err.message || String(err) });
    }
  };
`;

let workerInstance: Worker | null = null;
let canUseWorker = typeof window !== 'undefined' && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined';

function getWorker(): Worker | null {
  if (!canUseWorker) return null;
  if (!workerInstance) {
    try {
      const blob = new Blob([workerScript], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      workerInstance = new Worker(url);
      // Clean up URL object after worker creation
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.warn('Failed to initialize OffscreenCanvas Web Worker:', err);
      canUseWorker = false;
      return null;
    }
  }
  return workerInstance;
}

/**
 * Attempts to process an image job on a Web Worker.
 * Returns null if worker processing is unsupported or fails, signaling fallback to main thread Canvas.
 */
export function processInWorker(job: ImageWorkerJob): Promise<Blob | null> {
  return new Promise((resolve) => {
    const worker = getWorker();
    if (!worker) {
      resolve(null);
      return;
    }

    const handler = (e: MessageEvent<ImageWorkerResult>) => {
      if (e.data.id === job.id) {
        worker.removeEventListener('message', handler);
        if (e.data.success && e.data.blob) {
          resolve(e.data.blob);
        } else {
          console.warn('Worker conversion failed, falling back to main thread:', e.data.error);
          resolve(null);
        }
      }
    };

    worker.addEventListener('message', handler);

    try {
      if (job.bitmap && 'transferToImageBitmap' in job.bitmap) {
        worker.postMessage(job, [job.bitmap as any]);
      } else {
        worker.postMessage(job);
      }
    } catch (err) {
      worker.removeEventListener('message', handler);
      resolve(null);
    }
  });
}

/**
 * Terminates the web worker instance and releases memory.
 */
export function terminateImageWorker(): void {
  if (workerInstance) {
    workerInstance.terminate();
    workerInstance = null;
  }
}
