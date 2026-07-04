/**
 * Batch Conversion Queue State and Analytics
 */

export type QueueItemStatus = 'waiting' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface BatchQueueItem {
  id: string;
  file: File;
  name: string;
  status: QueueItemStatus;
  progress: number; // 0 to 100
  originalSize: number;
  previewUrl: string;
  convertedBlob?: Blob;
  convertedUrl?: string;
  convertedSize?: number;
  format?: string;
  width?: number;
  height?: number;
  processingTimeMs?: number;
  error?: string;
  isUnsupported?: boolean;
  unsupportedReason?: string;
}

export interface BatchQueueStats {
  totalCount: number;
  waitingCount: number;
  processingCount: number;
  completedCount: number;
  failedCount: number;
  cancelledCount: number;
  unsupportedCount: number;
  overallProgress: number; // 0 to 100
  speedMbPerSec: number;
  etaSeconds: number;
}

/**
 * Calculates real-time progress statistics, processing speed, and ETA for a batch queue.
 */
export function calculateQueueStats(items: BatchQueueItem[], startTimeMs?: number): BatchQueueStats {
  const totalCount = items.length;
  if (totalCount === 0) {
    return {
      totalCount: 0,
      waitingCount: 0,
      processingCount: 0,
      completedCount: 0,
      failedCount: 0,
      cancelledCount: 0,
      unsupportedCount: 0,
      overallProgress: 0,
      speedMbPerSec: 0,
      etaSeconds: 0,
    };
  }

  let waitingCount = 0;
  let processingCount = 0;
  let completedCount = 0;
  let failedCount = 0;
  let cancelledCount = 0;
  let unsupportedCount = 0;
  let totalProgressSum = 0;
  let totalProcessedBytes = 0;
  let remainingBytes = 0;

  for (const item of items) {
    if (item.isUnsupported) {
      unsupportedCount++;
      totalProgressSum += 100;
      continue;
    }

    switch (item.status) {
      case 'waiting':
        waitingCount++;
        remainingBytes += item.originalSize;
        break;
      case 'processing':
        processingCount++;
        totalProgressSum += item.progress;
        totalProcessedBytes += item.originalSize * (item.progress / 100);
        remainingBytes += item.originalSize * ((100 - item.progress) / 100);
        break;
      case 'completed':
        completedCount++;
        totalProgressSum += 100;
        totalProcessedBytes += item.originalSize;
        break;
      case 'failed':
        failedCount++;
        totalProgressSum += 100; // Count as done for overall progress bar
        break;
      case 'cancelled':
        cancelledCount++;
        totalProgressSum += 100;
        break;
    }
  }

  const overallProgress = Math.round(totalProgressSum / totalCount);

  let speedMbPerSec = 0;
  let etaSeconds = 0;

  if (startTimeMs && performance.now() > startTimeMs) {
    const elapsedSec = (performance.now() - startTimeMs) / 1000;
    if (elapsedSec > 0.1 && totalProcessedBytes > 0) {
      const bytesPerSec = totalProcessedBytes / elapsedSec;
      speedMbPerSec = Math.round((bytesPerSec / (1024 * 1024)) * 10) / 10;
      
      if (waitingCount + processingCount > 0 && bytesPerSec > 0) {
        etaSeconds = Math.ceil(remainingBytes / bytesPerSec);
      }
    }
  }

  return {
    totalCount,
    waitingCount,
    processingCount,
    completedCount,
    failedCount,
    cancelledCount,
    unsupportedCount,
    overallProgress,
    speedMbPerSec,
    etaSeconds,
  };
}
