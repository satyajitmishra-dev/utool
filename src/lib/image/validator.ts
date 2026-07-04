import { ImageConverterConfig } from './registry';

export interface ImageValidationResult {
  valid: boolean;
  errorCode?: 'EMPTY_FILE' | 'OVERSIZED' | 'WRONG_FORMAT' | 'CORRUPTED' | 'IDENTICAL_FORMAT' | 'UNSUPPORTED_BROWSER' | 'READ_ERROR';
  errorMessage?: string;
  recoveryAdvice?: string;
  detectedFormat?: string;
}

/**
 * Validates magic bytes of known image file types.
 */
async function validateMagicBytes(file: File, expectedFormats: string[]): Promise<boolean> {
  // If no specific formats expected or file is too small, skip magic bytes check
  if (file.size < 4) return false;

  try {
    const slice = file.slice(0, 16);
    const buffer = await slice.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    for (const format of expectedFormats) {
      const fmt = format.toLowerCase();
      if (fmt === 'png') {
        if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
      } else if (fmt === 'jpg' || fmt === 'jpeg') {
        if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
      } else if (fmt === 'gif') {
        if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return true;
      } else if (fmt === 'webp') {
        if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
            bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return true;
      } else if (fmt === 'bmp') {
        if (bytes[0] === 0x42 && bytes[1] === 0x4d) return true;
      } else if (fmt === 'ico') {
        if (bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) return true;
      } else if (fmt === 'tiff' || fmt === 'tif') {
        if ((bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00) ||
            (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a)) return true;
      } else if (fmt === 'heic' || fmt === 'heif') {
        if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
          const brandString = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
          if (['heic', 'heix', 'heim', 'heis', 'heiv', 'hevc', 'mif1', 'msf1'].includes(brandString.toLowerCase())) {
            return true;
          }
        }
      } else if (fmt === 'svg') {
        // SVG text check
        const textSlice = await file.slice(0, 1024).text();
        const clean = textSlice.trim().toLowerCase();
        if (clean.startsWith('<?xml') || clean.includes('<svg') || clean.startsWith('<!doctype svg')) {
          return true;
        }
      }
    }
  } catch (err) {
    console.warn('Magic byte verification error:', err);
    // On read error, fall back to false
    return false;
  }

  return false;
}

/**
 * Checks if the file is corrupted by attempting to decode its headers or bitmap data.
 * Uses createImageBitmap if available, with a graceful fallback for SVG or HEIC.
 */
async function checkCorruptionAndBrowserSupport(file: File, format: string): Promise<{ corrupted: boolean; unsupported: boolean }> {
  const fmt = format.toLowerCase();
  
  // SVG doesn't always work cleanly with createImageBitmap in some older browsers, check text parsing
  if (fmt === 'svg') {
    try {
      const text = await file.text();
      if (!text.includes('<svg')) return { corrupted: true, unsupported: false };
      return { corrupted: false, unsupported: false };
    } catch {
      return { corrupted: true, unsupported: false };
    }
  }

  // Check using createImageBitmap if supported in browser
  if (typeof window !== 'undefined' && 'createImageBitmap' in window) {
    try {
      const bitmap = await createImageBitmap(file);
      bitmap.close();
      return { corrupted: false, unsupported: false };
    } catch (err) {
      // If HEIC is not natively supported by browser, don't mark as corrupted immediately if we have fallback decoding later
      if (fmt === 'heic' || fmt === 'heif') {
        return { corrupted: false, unsupported: true };
      }
      return { corrupted: true, unsupported: false };
    }
  } else if (typeof window !== 'undefined') {
    // Fallback using HTMLImageElement
    return new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ corrupted: false, unsupported: false });
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        if (fmt === 'heic' || fmt === 'heif') {
          resolve({ corrupted: false, unsupported: true });
        } else {
          resolve({ corrupted: true, unsupported: false });
        }
      };
      img.src = objectUrl;
    });
  }

  return { corrupted: false, unsupported: false };
}

/**
 * Main validation entrypoint for a single image file against a converter tool configuration.
 */
export async function validateImageFile(file: File, config: ImageConverterConfig): Promise<ImageValidationResult> {
  // 1. Check existence and readability
  if (!file) {
    return {
      valid: false,
      errorCode: 'READ_ERROR',
      errorMessage: 'No file provided or file cannot be read.',
      recoveryAdvice: 'Please select a valid image file from your device.'
    };
  }

  // 2. Check if empty
  if (file.size === 0) {
    return {
      valid: false,
      errorCode: 'EMPTY_FILE',
      errorMessage: 'The selected file is empty.',
      recoveryAdvice: 'The file contains 0 bytes. Please select a valid, intact image file.'
    };
  }

  // 3. Check file size
  const maxSize = config.maxSizeBytes || 100 * 1024 * 1024; // 100 MB default
  if (file.size > maxSize) {
    const maxMb = Math.round(maxSize / (1024 * 1024));
    return {
      valid: false,
      errorCode: 'OVERSIZED',
      errorMessage: `Maximum supported file size is ${maxMb} MB.`,
      recoveryAdvice: `Your file size is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Please compress or resize your image before uploading.`
    };
  }

  // 4. Extract file extension and MIME type
  const fileNameParts = file.name.split('.');
  const extension = fileNameParts.length > 1 ? fileNameParts.pop()!.toLowerCase() : '';
  const mimeType = (file.type || '').toLowerCase();

  // 5. Check if input format matches tool's expected formats
  const supportedInputFormats = config.inputFormats.map(f => f.toLowerCase());
  const extMatches = supportedInputFormats.includes(extension);
  const mimeMatches = config.mimeTypes.some(m => mimeType.includes(m.toLowerCase())) ||
                      (extension === 'jpg' && mimeType.includes('jpeg')) ||
                      (extension === 'jpeg' && mimeType.includes('jpg'));

  if (!extMatches && !mimeMatches) {
    const friendlyInputs = config.inputFormats.map(f => f.toUpperCase()).join('/');
    return {
      valid: false,
      errorCode: 'WRONG_FORMAT',
      errorMessage: `Only ${friendlyInputs} images are supported.`,
      recoveryAdvice: `You uploaded a ".${extension || 'unknown'}" file. Please upload a ${friendlyInputs} image.`,
      detectedFormat: extension || mimeType || 'unknown'
    };
  }

  // 6. Magic byte validation (where possible)
  const magicValid = await validateMagicBytes(file, supportedInputFormats);
  if (!magicValid) {
    // Double check: if extension matched but magic bytes didn't match any supported format, it might be misnamed or corrupted
    // We allow SVG text mismatch or minor quirks if magic bytes check returned false, but let's check if it's completely invalid
    const isSvg = extension === 'svg' || mimeType.includes('svg');
    if (!isSvg && file.size >= 16) {
      // Let's verify if it actually matches any image magic byte
      const allFormats = ['png', 'jpg', 'gif', 'webp', 'bmp', 'ico', 'tiff', 'heic'];
      const anyImageMagic = await validateMagicBytes(file, allFormats);
      if (!anyImageMagic && !mimeType.startsWith('image/')) {
        const friendlyInputs = config.inputFormats.map(f => f.toUpperCase()).join('/');
        return {
          valid: false,
          errorCode: 'WRONG_FORMAT',
          errorMessage: `The file content does not match a valid ${friendlyInputs} image header.`,
          recoveryAdvice: `This file appears to be misnamed or not an image. Please upload a valid ${friendlyInputs} file.`,
          detectedFormat: extension || 'unknown'
        };
      }
    }
  }

  // 7. Check Same-Format workflow (e.g. PNG -> PNG on PNG to JPG page)
  if (!config.allowSameFormat) {
    const outputFmt = config.outputFormat.toLowerCase();
    const isSameFormat = (extension === outputFmt) || 
                         (outputFmt === 'jpg' && (extension === 'jpg' || extension === 'jpeg')) ||
                         (outputFmt === 'jpeg' && (extension === 'jpg' || extension === 'jpeg')) ||
                         (mimeType === `image/${outputFmt}`) ||
                         (outputFmt === 'jpg' && mimeType === 'image/jpeg');

    if (isSameFormat) {
      return {
        valid: false,
        errorCode: 'IDENTICAL_FORMAT',
        errorMessage: 'Input and output formats are identical.',
        recoveryAdvice: `You uploaded a ${outputFmt.toUpperCase()} file to a ${config.title} converter. If you want to compress or resize this image without changing format, please use our Image Compressor or Image Resizer tools.`,
        detectedFormat: outputFmt.toUpperCase()
      };
    }
  }

  // 8. File corruption & browser compatibility detection
  const { corrupted, unsupported } = await checkCorruptionAndBrowserSupport(file, extension);
  if (corrupted) {
    return {
      valid: false,
      errorCode: 'CORRUPTED',
      errorMessage: 'The selected image appears to be corrupted.',
      recoveryAdvice: 'We cannot read or decode this image file. Please export or save the file again and retry.'
    };
  }

  if (unsupported) {
    return {
      valid: false,
      errorCode: 'UNSUPPORTED_BROWSER',
      errorMessage: "Your browser doesn't support decoding this image format directly.",
      recoveryAdvice: 'Please try using a modern version of Chrome, Firefox, Safari, or Edge.'
    };
  }

  // Passed all validations!
  return {
    valid: true,
    detectedFormat: extension.toUpperCase() || 'IMAGE'
  };
}
