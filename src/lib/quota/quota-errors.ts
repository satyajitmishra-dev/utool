export class QuotaError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = "QuotaError";
  }
}

export class QuotaExceededError extends QuotaError {
  constructor(message = "Daily limit reached. Please upgrade to Pro for unlimited access.") {
    super(message, "QUOTA_EXCEEDED");
    this.name = "QuotaExceededError";
  }
}

export class MaintenanceModeError extends QuotaError {
  constructor(message = "UTool is currently undergoing scheduled maintenance. Please check back later.") {
    super(message, "MAINTENANCE_ACTIVE");
    this.name = "MaintenanceModeError";
  }
}

export class QuotaDisabledError extends QuotaError {
  constructor(message = "Usage limits are temporarily disabled.") {
    super(message, "QUOTA_DISABLED");
    this.name = "QuotaDisabledError";
  }
}

export class OfflineBlockedError extends QuotaError {
  constructor(message = "You're offline. Reconnect to continue using tools.") {
    super(message, "OFFLINE_BLOCKED");
    this.name = "OfflineBlockedError";
  }
}

export class IdempotencyError extends QuotaError {
  constructor(message = "This consumption request has already been processed.") {
    super(message, "IDEMPOTENCY_CONFLICT");
    this.name = "IdempotencyError";
  }
}
