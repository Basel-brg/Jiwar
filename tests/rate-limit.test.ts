import { describe, expect, it } from "vitest";
import { FixedWindowRateLimiter, resolveClientKey } from "@/lib/rate-limit-core";

function headers(map: Record<string, string>): { get(name: string): string | null } {
  return { get: (name) => map[name.toLowerCase()] ?? null };
}

describe("FixedWindowRateLimiter", () => {
  it("allows up to the limit then blocks within the window", () => {
    const rl = new FixedWindowRateLimiter();
    const t = 1_000_000;
    for (let i = 0; i < 3; i += 1) {
      expect(rl.hit("b", "ip", 3, 60_000, t + i).allowed).toBe(true);
    }
    const blocked = rl.hit("b", "ip", 3, 60_000, t + 10);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  it("resets after the window elapses", () => {
    const rl = new FixedWindowRateLimiter();
    const t = 5_000_000;
    rl.hit("b", "ip", 1, 1_000, t);
    expect(rl.hit("b", "ip", 1, 1_000, t + 500).allowed).toBe(false);
    expect(rl.hit("b", "ip", 1, 1_000, t + 1_001).allowed).toBe(true);
  });

  it("keys independently by bucket and client", () => {
    const rl = new FixedWindowRateLimiter();
    const t = 9_000_000;
    expect(rl.hit("login", "1.1.1.1", 1, 60_000, t).allowed).toBe(true);
    expect(rl.hit("login", "1.1.1.1", 1, 60_000, t).allowed).toBe(false);
    expect(rl.hit("login", "2.2.2.2", 1, 60_000, t).allowed).toBe(true);
    expect(rl.hit("track", "1.1.1.1", 1, 60_000, t).allowed).toBe(true);
  });

  it("reports remaining hits", () => {
    const rl = new FixedWindowRateLimiter();
    expect(rl.hit("b", "k", 5, 1_000, 1).remaining).toBe(4);
    expect(rl.hit("b", "k", 5, 1_000, 2).remaining).toBe(3);
  });

  it("cleans up stale keys", () => {
    const rl = new FixedWindowRateLimiter();
    rl.hit("b", "a", 5, 1_000, 100);
    rl.hit("b", "c", 5, 1_000, 100);
    expect(rl.size).toBe(2);
    rl.hit("b", "d", 5, 1_000, 200_000);
    expect(rl.size).toBe(1);
  });
});

describe("resolveClientKey", () => {
  it("uses the first x-forwarded-for hop", () => {
    expect(resolveClientKey(headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }))).toBe(
      "203.0.113.5"
    );
  });
  it("falls back to x-real-ip then unknown", () => {
    expect(resolveClientKey(headers({ "x-real-ip": "198.51.100.7" }))).toBe("198.51.100.7");
    expect(resolveClientKey(headers({}))).toBe("unknown");
  });
});
