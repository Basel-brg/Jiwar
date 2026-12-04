/**
 * Pure fixed-window rate limiter (no framework imports, unit-testable).
 *
 * NOTE: state lives in process memory, so limits are enforced PER INSTANCE. On a multi-instance
 * or serverless deployment each instance keeps its own counters; use a shared store (Redis/Upstash)
 * if a global limit is required.
 */

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Seconds until the current window resets (>= 1). */
  retryAfterSeconds: number;
}

interface WindowEntry {
  count: number;
  resetAt: number;
}

const CLEANUP_INTERVAL_MS = 60_000;

export class FixedWindowRateLimiter {
  private readonly entries = new Map<string, WindowEntry>();
  private lastCleanupAt = 0;

  /** Registers a hit for `(bucket, clientKey)` and returns whether it is allowed. */
  hit(
    bucket: string,
    clientKey: string,
    limit: number,
    windowMs: number,
    now: number = Date.now()
  ): RateLimitDecision {
    this.cleanup(now);
    const key = `${bucket}\u0000${clientKey}`;
    const existing = this.entries.get(key);

    if (existing === undefined || existing.resetAt <= now) {
      const entry: WindowEntry = { count: 1, resetAt: now + windowMs };
      this.entries.set(key, entry);
      return {
        allowed: limit >= 1,
        limit,
        remaining: Math.max(0, limit - 1),
        retryAfterSeconds: Math.max(1, Math.ceil(windowMs / 1000)),
      };
    }

    existing.count += 1;
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return {
      allowed: existing.count <= limit,
      limit,
      remaining: Math.max(0, limit - existing.count),
      retryAfterSeconds,
    };
  }

  /** Number of tracked keys (for tests / diagnostics). */
  get size(): number {
    return this.entries.size;
  }

  reset(): void {
    this.entries.clear();
    this.lastCleanupAt = 0;
  }

  /** Drops expired windows at most once per CLEANUP_INTERVAL_MS to keep memory bounded. */
  private cleanup(now: number): void {
    if (now - this.lastCleanupAt < CLEANUP_INTERVAL_MS) return;
    this.lastCleanupAt = now;
    for (const [key, entry] of this.entries) {
      if (entry.resetAt <= now) this.entries.delete(key);
    }
  }
}

/** Client IP from the first `x-forwarded-for` hop, then `x-real-ip`, else "unknown". */
export function resolveClientKey(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded !== null) {
    const first = forwarded.split(",")[0]?.trim();
    if (first !== undefined && first.length > 0) return first;
  }
  const real = headers.get("x-real-ip")?.trim();
  if (real !== undefined && real.length > 0) return real;
  return "unknown";
}
