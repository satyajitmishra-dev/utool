/**
 * Universal Image Converter Registry
 * Single source of truth for all image conversion tools in UTool.
 * Prevents hardcoded validation in UI components.
 */

export interface ImageConverterSettingsSchema {
  showQuality?: boolean;
  showBackgroundColor?: boolean;
  showResolutionScale?: boolean;
  showResize?: boolean;
  defaultQuality?: number;
  defaultBgColor?: string;
  defaultScale?: number;
}

export interface ImageConverterConfig {
  slug: string;
  title: string;
  description: string;
  inputFormats: string[];    // Normalized extensions without dots, e.g., ['jpg', 'jpeg']
  outputFormat: string;      // Normalized extension without dot, e.g., 'png'
  mimeTypes: string[];       // Accepted input MIME types
  accept: string;            // HTML input accept attribute string
  maxSizeBytes?: number;     // Maximum file size in bytes (default 100 MB)
  allowSameFormat?: boolean; // False by default for format converters
  warningMessage?: string;   // Tool-specific warnings (e.g. JPG transparency loss)
  infoMessage?: string;      // Helpful tool tips
  settingsSchema?: ImageConverterSettingsSchema;
}

const DEFAULT_MAX_SIZE = 100 * 1024 * 1024; // 100 MB

export const IMAGE_CONVERTER_REGISTRY: Record<string, ImageConverterConfig> = {
  'jpg-to-png': {
    slug: 'jpg-to-png',
    title: 'JPG to PNG',
    description: 'Convert JPG images to lossless PNG format with high visual fidelity.',
    inputFormats: ['jpg', 'jpeg'],
    outputFormat: 'png',
    mimeTypes: ['image/jpeg', 'image/jpg'],
    accept: '.jpg,.jpeg,image/jpeg',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    warningMessage: 'JPG images do not contain transparency. The generated PNG will use an opaque background.',
    settingsSchema: {
      showQuality: false, // PNG is lossless
      showResize: true,
    },
  },
  'png-to-jpg': {
    slug: 'png-to-jpg',
    title: 'PNG to JPG',
    description: 'Convert PNG images to compressed JPG format. Easily replace transparent pixels with custom solid background colors.',
    inputFormats: ['png'],
    outputFormat: 'jpg',
    mimeTypes: ['image/png'],
    accept: '.png,image/png',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    infoMessage: 'Transparent pixels cannot exist in JPG. Choose a solid background color below.',
    settingsSchema: {
      showQuality: true,
      showBackgroundColor: true,
      showResize: true,
      defaultQuality: 0.85,
      defaultBgColor: '#FFFFFF',
    },
  },
  'png-to-jpg-converter': {
    slug: 'png-to-jpg-converter',
    title: 'PNG → JPG Converter Suite',
    description: 'Convert PNG images to JPEG format client-side in batches. Handles transparent backgrounds and compression.',
    inputFormats: ['png'],
    outputFormat: 'jpg',
    mimeTypes: ['image/png'],
    accept: '.png,image/png',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    infoMessage: 'Transparent pixels cannot exist in JPG. Choose a solid background color below.',
    settingsSchema: {
      showQuality: true,
      showBackgroundColor: true,
      showResize: true,
      defaultQuality: 0.85,
      defaultBgColor: '#FFFFFF',
    },
  },
  'svg-to-png': {
    slug: 'svg-to-png',
    title: 'SVG to PNG',
    description: 'Convert SVG vector illustrations into high-resolution PNG raster images at custom resolution scales.',
    inputFormats: ['svg'],
    outputFormat: 'png',
    mimeTypes: ['image/svg+xml', 'text/xml', 'application/xml'],
    accept: '.svg,image/svg+xml',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showResolutionScale: true,
      showBackgroundColor: true,
      defaultScale: 2,
      defaultBgColor: 'transparent',
    },
  },
  'webp-converter': {
    slug: 'webp-converter',
    title: 'WebP Converter',
    description: 'Convert standard PNG, JPG, and GIF images into the modern, highly compressed WebP format.',
    inputFormats: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'tiff'],
    outputFormat: 'webp',
    mimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/bmp', 'image/tiff'],
    accept: '.png,.jpg,.jpeg,.gif,.bmp,.tiff,image/png,image/jpeg,image/gif,image/bmp,image/tiff',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showQuality: true,
      showResize: true,
      defaultQuality: 0.82,
    },
  },
  'webp-to-png': {
    slug: 'webp-to-png',
    title: 'WebP to PNG',
    description: 'Convert modern WebP images into universally compatible lossless PNG images.',
    inputFormats: ['webp'],
    outputFormat: 'png',
    mimeTypes: ['image/webp'],
    accept: '.webp,image/webp',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showResize: true,
    },
  },
  'webp-to-jpg': {
    slug: 'webp-to-jpg',
    title: 'WebP to JPG',
    description: 'Convert WebP images into standard JPG files with customizable background colors for transparent areas.',
    inputFormats: ['webp'],
    outputFormat: 'jpg',
    mimeTypes: ['image/webp'],
    accept: '.webp,image/webp',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showQuality: true,
      showBackgroundColor: true,
      showResize: true,
      defaultQuality: 0.85,
      defaultBgColor: '#FFFFFF',
    },
  },
  'png-to-webp': {
    slug: 'png-to-webp',
    title: 'PNG to WebP',
    description: 'Convert PNG images into lightweight WebP format with alpha transparency preserved.',
    inputFormats: ['png'],
    outputFormat: 'webp',
    mimeTypes: ['image/png'],
    accept: '.png,image/png',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showQuality: true,
      showResize: true,
      defaultQuality: 0.82,
    },
  },
  'jpg-to-webp': {
    slug: 'jpg-to-webp',
    title: 'JPG to WebP',
    description: 'Convert JPG photographs into modern WebP format for faster web page loading.',
    inputFormats: ['jpg', 'jpeg'],
    outputFormat: 'webp',
    mimeTypes: ['image/jpeg', 'image/jpg'],
    accept: '.jpg,.jpeg,image/jpeg',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showQuality: true,
      showResize: true,
      defaultQuality: 0.82,
    },
  },
  'heic-to-jpg': {
    slug: 'heic-to-jpg',
    title: 'HEIC to JPG',
    description: 'Convert Apple iPhone HEIC/HEIF photos into universally compatible JPG images locally in your browser.',
    inputFormats: ['heic', 'heif'],
    outputFormat: 'jpg',
    mimeTypes: ['image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence'],
    accept: '.heic,.heif,image/heic,image/heif',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showQuality: true,
      showResize: true,
      defaultQuality: 0.88,
    },
  },
  'heic-to-png': {
    slug: 'heic-to-png',
    title: 'HEIC to PNG',
    description: 'Convert High Efficiency Image Format (HEIC) photos to lossless PNG format.',
    inputFormats: ['heic', 'heif'],
    outputFormat: 'png',
    mimeTypes: ['image/heic', 'image/heif'],
    accept: '.heic,.heif,image/heic,image/heif',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showResize: true,
    },
  },
  'gif-to-png': {
    slug: 'gif-to-png',
    title: 'GIF to PNG',
    description: 'Extract or convert GIF graphics into still PNG images.',
    inputFormats: ['gif'],
    outputFormat: 'png',
    mimeTypes: ['image/gif'],
    accept: '.gif,image/gif',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showResize: true,
    },
  },
  'gif-to-jpg': {
    slug: 'gif-to-jpg',
    title: 'GIF to JPG',
    description: 'Convert GIF images to JPG format with customizable background color.',
    inputFormats: ['gif'],
    outputFormat: 'jpg',
    mimeTypes: ['image/gif'],
    accept: '.gif,image/gif',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showQuality: true,
      showBackgroundColor: true,
      showResize: true,
      defaultQuality: 0.85,
      defaultBgColor: '#FFFFFF',
    },
  },
  'bmp-to-png': {
    slug: 'bmp-to-png',
    title: 'BMP to PNG',
    description: 'Convert uncompressed Windows BMP bitmaps into efficient, lossless PNG images.',
    inputFormats: ['bmp'],
    outputFormat: 'png',
    mimeTypes: ['image/bmp', 'image/x-ms-bmp', 'image/x-bitmap'],
    accept: '.bmp,image/bmp,image/x-ms-bmp',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showResize: true,
    },
  },
  'bmp-to-jpg': {
    slug: 'bmp-to-jpg',
    title: 'BMP to JPG',
    description: 'Convert Windows BMP bitmap files into standard JPEG images.',
    inputFormats: ['bmp'],
    outputFormat: 'jpg',
    mimeTypes: ['image/bmp', 'image/x-ms-bmp'],
    accept: '.bmp,image/bmp',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showQuality: true,
      showResize: true,
      defaultQuality: 0.85,
    },
  },
  'ico-to-png': {
    slug: 'ico-to-png',
    title: 'ICO to PNG',
    description: 'Convert website favicon ICO files into standard PNG images.',
    inputFormats: ['ico'],
    outputFormat: 'png',
    mimeTypes: ['image/x-icon', 'image/vnd.microsoft.icon', 'image/ico'],
    accept: '.ico,image/x-icon,image/vnd.microsoft.icon',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showResize: true,
    },
  },
  'tiff-to-png': {
    slug: 'tiff-to-png',
    title: 'TIFF to PNG',
    description: 'Convert high-resolution TIFF/TIF graphics into universally supported PNG images.',
    inputFormats: ['tiff', 'tif'],
    outputFormat: 'png',
    mimeTypes: ['image/tiff', 'image/x-tiff'],
    accept: '.tiff,.tif,image/tiff',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showResize: true,
    },
  },
  'tiff-to-jpg': {
    slug: 'tiff-to-jpg',
    title: 'TIFF to JPG',
    description: 'Convert TIFF graphics to compressed JPG format.',
    inputFormats: ['tiff', 'tif'],
    outputFormat: 'jpg',
    mimeTypes: ['image/tiff', 'image/x-tiff'],
    accept: '.tiff,.tif,image/tiff',
    maxSizeBytes: DEFAULT_MAX_SIZE,
    allowSameFormat: false,
    settingsSchema: {
      showQuality: true,
      showResize: true,
      defaultQuality: 0.85,
    },
  },
};

/**
 * Retrieves the configuration for a given converter slug.
 * Resolves aliases and falls back gracefully.
 */
export function getImageConverterConfig(slug: string): ImageConverterConfig | undefined {
  if (!slug) return undefined;
  const normalized = slug.toLowerCase().trim();
  
  if (IMAGE_CONVERTER_REGISTRY[normalized]) {
    return IMAGE_CONVERTER_REGISTRY[normalized];
  }
  
  // Handle aliases or reverse mappings if needed
  if (normalized === 'jpg-to-png-converter') return IMAGE_CONVERTER_REGISTRY['jpg-to-png'];
  if (normalized === 'png-to-jpg-converter') return IMAGE_CONVERTER_REGISTRY['png-to-jpg'];
  
  return undefined;
}

/**
 * Checks if a given tool slug is an image converter managed by this engine.
 */
export function isImageConverterTool(slug: string): boolean {
  return !!getImageConverterConfig(slug);
}

/**
 * Gets all registered image converter configurations.
 */
export function getAllImageConverters(): ImageConverterConfig[] {
  return Object.values(IMAGE_CONVERTER_REGISTRY);
}

export function getToolsByInputFormat(format: string): ImageConverterConfig[] {
  return Object.values(IMAGE_CONVERTER_REGISTRY).filter((c) => c.inputFormats.includes(format));
}

export function getToolsByOutputFormat(format: string): ImageConverterConfig[] {
  return Object.values(IMAGE_CONVERTER_REGISTRY).filter((c) => c.outputFormat === format);
}

