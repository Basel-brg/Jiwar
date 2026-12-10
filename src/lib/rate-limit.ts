import "server-only";
import { ApiError } from "@/lib/http";
import { FixedWindowRateLimiter, resolveClientKey } from "./rate-limit-core";

/**
 * In-memory rate limiting. Counters live in process memory, therefore limits are PER INSTANCE
 * (each server/serverless instance counts separately). Swap the store for Redis if a global
 * limit is needed.
 */
const limiter = new FixedWindowRateLimiter();

export interface RateLimitRule {
  /** Logical bucket name, e.g. "auth.login.ip". */
  bucket: string;
  limit: number;
  windowMs: number;
  /** Extra discriminator appended to the client IP (e.g. a normalized email). */
  extraKey?: string;
  /**
   * When false, the key is `extraKey` alone (not prefixed with the client IP). Use it for
   * per-account limits that must hold even if the client rotates or spoofs its IP headers.
   */
  includeIp?: boolean;
}

export const MINUTE = 60_000;

export function getClientKey(req: Request): string {
  return resolveClientKey(req.headers);
}

/** Throws `ApiError(429, "RATE_LIMITED")` with a `Retry-After` header when the rule is exceeded. */
export function enforceRateLimit(req: Request, ...rules: RateLimitRule[]): void {
  const ip = getClientKey(req);
  for (const rule of rules) {
    const clientKey =
      rule.extraKey === undefined
        ? ip
        : rule.includeIp === false
          ? rule.extraKey
          : `${ip}|${rule.extraKey}`;
    const decision = limiter.hit(rule.bucket, clientKey, rule.limit, rule.windowMs);
    if (!decision.allowed) {
      throw new ApiError(
        429,
        "RATE_LIMITED",
        `عدد المحاولات كبير جداً، يرجى الانتظار ${formatWait(decision.retryAfterSeconds)} ثم إعادة المحاولة`,
        {
          headers: {
            "Retry-After": String(decision.retryAfterSeconds),
            "Cache-Control": "no-store",
          },
        }
      );
    }
  }
}

function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} ثانية`;
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? "دقيقة" : `${minutes} دقائق`;
}
