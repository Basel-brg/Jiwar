import { describe, expect, it } from "vitest";
import { effectivePoolStatus, poolStatusWhere } from "@/lib/pool-status";

const now = new Date("2026-12-04T12:00:00Z");
const past = new Date("2026-12-04T11:00:00Z");
const future = new Date("2026-12-04T13:00:00Z");

describe("effectivePoolStatus", () => {
  it("reports an OPEN pool past its deadline as EXPIRED", () => {
    expect(effectivePoolStatus("OPEN", past, now)).toBe("EXPIRED");
  });
  it("treats the exact deadline as expired", () => {
    expect(effectivePoolStatus("OPEN", now, now)).toBe("EXPIRED");
  });
  it("keeps an OPEN pool before its deadline OPEN", () => {
    expect(effectivePoolStatus("OPEN", future, now)).toBe("OPEN");
  });
  it("never changes non-OPEN statuses", () => {
    expect(effectivePoolStatus("LOCKED", past, now)).toBe("LOCKED");
    expect(effectivePoolStatus("SHIPPING", past, now)).toBe("SHIPPING");
    expect(effectivePoolStatus("DELIVERED", past, now)).toBe("DELIVERED");
    expect(effectivePoolStatus("EXPIRED", future, now)).toBe("EXPIRED");
  });
});

describe("poolStatusWhere", () => {
  it("OPEN only matches pools before their deadline", () => {
    expect(poolStatusWhere("OPEN", now)).toEqual({ status: "OPEN", expiresAt: { gt: now } });
  });
  it("EXPIRED also matches stale OPEN pools", () => {
    expect(poolStatusWhere("EXPIRED", now)).toEqual({
      OR: [{ status: "EXPIRED" }, { status: "OPEN", expiresAt: { lte: now } }],
    });
  });
  it("other statuses filter on the stored value", () => {
    expect(poolStatusWhere("SHIPPING", now)).toEqual({ status: "SHIPPING" });
  });
});
