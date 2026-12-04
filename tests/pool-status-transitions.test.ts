import { describe, expect, it } from "vitest";
import {
  evaluatePoolTransition,
  getAllowedNextStatuses,
  type TransitionSubject,
} from "@/features/admin/pool-status-transitions";
import type { PoolStatusValue } from "@/features/admin/types";

const NOW = new Date("2026-12-04T12:00:00Z");
const FUTURE = new Date("2026-12-10T12:00:00Z");
const PAST = new Date("2026-12-01T12:00:00Z");

function pool(overrides: Partial<TransitionSubject>): TransitionSubject {
  return { status: "OPEN", claimedUnits: 3, maxUnits: 10, expiresAt: FUTURE, ...overrides };
}

describe("evaluatePoolTransition", () => {
  const allowed: [PoolStatusValue, PoolStatusValue][] = [
    ["OPEN", "LOCKED"],
    ["OPEN", "EXPIRED"],
    ["LOCKED", "OPEN"],
    ["LOCKED", "SHIPPING"],
    ["LOCKED", "EXPIRED"],
    ["SHIPPING", "DELIVERED"],
    ["EXPIRED", "OPEN"],
  ];
  for (const [from, to] of allowed) {
    it(`allows ${from} -> ${to} when guards pass`, () => {
      expect(evaluatePoolTransition(pool({ status: from }), to, NOW)).toEqual({ ok: true });
    });
  }

  const forbidden: [PoolStatusValue, PoolStatusValue][] = [
    ["OPEN", "SHIPPING"],
    ["OPEN", "DELIVERED"],
    ["LOCKED", "DELIVERED"],
    ["SHIPPING", "OPEN"],
    ["SHIPPING", "LOCKED"],
    ["SHIPPING", "EXPIRED"],
    ["DELIVERED", "OPEN"],
    ["DELIVERED", "SHIPPING"],
    ["EXPIRED", "LOCKED"],
    ["EXPIRED", "SHIPPING"],
    ["EXPIRED", "DELIVERED"],
  ];
  for (const [from, to] of forbidden) {
    it(`rejects ${from} -> ${to}`, () => {
      const verdict = evaluatePoolTransition(pool({ status: from }), to, NOW);
      expect(verdict.ok).toBe(false);
      if (!verdict.ok) expect(verdict.code).toBe("INVALID_TRANSITION");
    });
  }

  it("flags same-status requests", () => {
    const verdict = evaluatePoolTransition(pool({ status: "OPEN" }), "OPEN", NOW);
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.code).toBe("SAME_STATUS");
  });

  it("blocks LOCKED -> OPEN when the pool is full", () => {
    const verdict = evaluatePoolTransition(
      pool({ status: "LOCKED", claimedUnits: 10, maxUnits: 10 }),
      "OPEN",
      NOW
    );
    expect(verdict.ok).toBe(false);
  });

  it("blocks reopening once the deadline passed (LOCKED and EXPIRED)", () => {
    expect(evaluatePoolTransition(pool({ status: "LOCKED", expiresAt: PAST }), "OPEN", NOW).ok).toBe(false);
    expect(evaluatePoolTransition(pool({ status: "EXPIRED", expiresAt: PAST }), "OPEN", NOW).ok).toBe(false);
  });
});

describe("getAllowedNextStatuses", () => {
  it("lists only valid next statuses", () => {
    expect(getAllowedNextStatuses(pool({ status: "OPEN" }), NOW)).toEqual(["LOCKED", "EXPIRED"]);
    expect(getAllowedNextStatuses(pool({ status: "SHIPPING" }), NOW)).toEqual(["DELIVERED"]);
    expect(getAllowedNextStatuses(pool({ status: "DELIVERED" }), NOW)).toEqual([]);
  });
  it("omits OPEN when guards fail", () => {
    expect(
      getAllowedNextStatuses(pool({ status: "LOCKED", claimedUnits: 10 }), NOW)
    ).toEqual(["SHIPPING", "EXPIRED"]);
    expect(getAllowedNextStatuses(pool({ status: "EXPIRED", expiresAt: PAST }), NOW)).toEqual([]);
    expect(getAllowedNextStatuses(pool({ status: "EXPIRED" }), NOW)).toEqual(["OPEN"]);
  });
});
