/**
 * Image Compression Utilities and Presets
 */

export interface QualityPreset {
  id: string;
  name: string;
  description: string;
  quality: number; // 0.1 to 1.0
  recommendedFor: string[];
}

export const QUALITY_PRESETS: QualityPreset[] = [
  {
    id: 'standard',
    name: 'Standard (Compressed)',
    description: 'Optimized file size with high visual quality. Ideal for websites and sharing.',
    quality: 0.82,
    recommendedFor: ['jpg', 'jpeg', 'webp'],
  },
  {
    id: 'high-quality',
    name: 'High Quality (Print)',
    description: 'Minimal compression artifacts. Best for detailed photography and print.',
    quality: 0.95,
    recommendedFor: ['jpg', 'jpeg', 'webp'],
  },
  {
    id: 'lossless',
    name: 'Lossless (100% Quality)',
    description: 'Zero visual quality loss. Maximum file size.',
    quality: 1.0,
    recommendedFor: ['jpg', 'jpeg', 'webp', 'png'],
  },
];

/**
 * Calculates the percentage reduction in file size.
 * Returns positive number for size reduction (e.g., 45% smaller) or negative if larger.
 */
export function calculateCompressionPercentage(originalBytes: number, convertedBytes: number): number {
  if (originalBytes <= 0) return 0;
  const reduction = ((originalBytes - convertedBytes) / originalBytes) * 100;
  return Math.round(reduction * 10) / 10;
}

/**
 * Formats byte size into human-readable strings (KB, MB).
 */
export function formatByteSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Rough estimation of output file size based on dimensions, format, and quality.
 * Useful for providing live UI feedback before actual encoding completes.
 */
export function estimateOutputSize(width: number, height: number, targetFormat: string, quality: number = 0.85): number {
  const pixels = width * height;
  const fmt = targetFormat.toLowerCase();

  if (fmt === 'png' || fmt === 'image/png') {
    // Lossless PNG typically averages 1.5 - 2.5 bytes per pixel depending on complexity
    return Math.round(pixels * 1.8);
  } else if (fmt === 'jpg' || fmt === 'jpeg' || fmt === 'image/jpeg' || fmt === 'image/jpg') {
    // JPEG scales non-linearly with quality
    const bpp = 0.15 + (quality * quality * 0.95);
    return Math.round(pixels * bpp);
  } else if (fmt === 'webp' || fmt === 'image/webp') {
    // WebP is generally 25-30% smaller than JPEG at equivalent visual quality
    const bpp = 0.12 + (quality * quality * 0.70);
    return Math.round(pixels * bpp);
  }

  return Math.round(pixels * 1.0);
}
