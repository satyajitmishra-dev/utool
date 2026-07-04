/**
 * Privacy-Safe LocalStorage History for Image Conversions.
 * Logs statistical metadata only; NEVER stores file contents or binary payloads.
 */

export interface ImageHistoryRecord {
  id: string;
  toolSlug: string;
  toolTitle: string;
  originalName: string;
  convertedName: string;
  originalSize: number;
  convertedSize: number;
  format: string;
  timestamp: number;
  processingTimeMs: number;
}

const STORAGE_KEY = 'utool_image_conversion_history';
const MAX_HISTORY_ITEMS = 50;

/**
 * Retrieves past conversion records from LocalStorage.
 */
export function getImageHistory(toolSlug?: string): ImageHistoryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const list: ImageHistoryRecord[] = JSON.parse(raw);
    if (toolSlug) {
      return list.filter(item => item.toolSlug === toolSlug);
    }
    return list;
  } catch (err) {
    console.warn('Failed to read image history from LocalStorage:', err);
    return [];
  }
}

/**
 * Adds a new conversion record to LocalStorage.
 */
export function addImageHistoryRecord(record: Omit<ImageHistoryRecord, 'id' | 'timestamp'>): ImageHistoryRecord {
  const newRecord: ImageHistoryRecord = {
    ...record,
    id: `hist_${Date.now()}_${Math.random()}`,
    timestamp: Date.now(),
  };

  if (typeof window === 'undefined') return newRecord;

  try {
    const existing = getImageHistory();
    const updated = [newRecord, ...existing].slice(0, MAX_HISTORY_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Failed to save image history record:', err);
  }

  return newRecord;
}

/**
 * Clears history for a specific tool or entirely.
 */
export function clearImageHistory(toolSlug?: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (!toolSlug) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      const existing = getImageHistory();
      const remaining = existing.filter(item => item.toolSlug !== toolSlug);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    }
  } catch (err) {
    console.warn('Failed to clear image history:', err);
  }
}

/**
 * Deletes a single history item by ID.
 */
export function deleteImageHistoryRecord(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getImageHistory();
    const updated = existing.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Failed to delete image history item:', err);
  }
}
