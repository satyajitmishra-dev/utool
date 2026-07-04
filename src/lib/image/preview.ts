/**
 * Image Preview Transformation Utilities
 */

export interface PreviewTransform {
  scale: number; // 0.25 to 4.0
  rotation: number; // 0, 90, 180, 270
  panX: number;
  panY: number;
}

export const DEFAULT_TRANSFORM: PreviewTransform = {
  scale: 1.0,
  rotation: 0,
  panX: 0,
  panY: 0,
};

export function zoomIn(current: PreviewTransform, step: number = 0.25): PreviewTransform {
  return {
    ...current,
    scale: Math.min(current.scale + step, 4.0),
  };
}

export function zoomOut(current: PreviewTransform, step: number = 0.25): PreviewTransform {
  return {
    ...current,
    scale: Math.max(current.scale - step, 0.25),
  };
}

export function resetTransform(): PreviewTransform {
  return { ...DEFAULT_TRANSFORM };
}

export function rotateClockwise(current: PreviewTransform): PreviewTransform {
  return {
    ...current,
    rotation: (current.rotation + 90) % 360,
  };
}

export function rotateCounterClockwise(current: PreviewTransform): PreviewTransform {
  return {
    ...current,
    rotation: (current.rotation - 90 + 360) % 360,
  };
}
