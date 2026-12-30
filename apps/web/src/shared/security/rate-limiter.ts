import { RateLimitedError } from "@/shared/errors/app-error";

export interface RateLimiter {
  assertAllowed(key: string): void;
  recordFailure(key: string): void;
  resetKey(key: string): void;
}

const MAX_TRACKED_KEYS = 2000;

export class SlidingWindowRateLimiter implements RateLimiter {
  private readonly attempts = new Map<string, number[]>();

  constructor(
    private readonly maxAttempts = 5,
    private readonly windowMs = 5 * 60 * 1000
  ) {}

  private pruneExpired(key: string, now: number): number[] {
    const timestamps = this.attempts.get(key) ?? [];
    const active = timestamps.filter((timestamp) => now - timestamp < this.windowMs);
    if (active.length === 0) {
      this.attempts.delete(key);
      return [];
    }
    this.attempts.set(key, active);
    return active;
  }

  private evictUnblockedIfOverCapacity(now: number): void {
    if (this.attempts.size < MAX_TRACKED_KEYS) {
      return;
    }
    for (const key of this.attempts.keys()) {
      this.pruneExpired(key, now);
    }
    if (this.attempts.size < MAX_TRACKED_KEYS) {
      return;
    }
    for (const [key, timestamps] of this.attempts.entries()) {
      if (timestamps.length < this.maxAttempts) {
        this.attempts.delete(key);
        return;
      }
    }
  }

  assertAllowed(key: string): void {
    const now = Date.now();
    const active = this.pruneExpired(key, now);
    if (active.length < this.maxAttempts) {
      return;
    }
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
    throw new RateLimitedError(retryAfterSeconds);
  }

  recordFailure(key: string): void {
    const now = Date.now();
    this.evictUnblockedIfOverCapacity(now);
    const active = this.pruneExpired(key, now);
    active.push(now);
    this.attempts.set(key, active);
  }

  resetKey(key: string): void {
    this.attempts.delete(key);
  }
}
