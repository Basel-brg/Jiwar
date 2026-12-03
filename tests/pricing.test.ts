import { describe, expect, it } from "vitest";
import { calculatePoolPricing } from "@/lib/pricing";

const tiers = [
  { id: "t1", minUnits: 5, priceCents: 900 },
  { id: "t2", minUnits: 10, priceCents: 800 },
  { id: "t3", minUnits: 20, priceCents: 700 },
];

describe("calculatePoolPricing", () => {
  it("returns base price with no tiers", () => {
    const r = calculatePoolPricing(1000, [], 7);
    expect(r.activePriceCents).toBe(1000);
    expect(r.lowestTierPriceCents).toBe(1000);
    expect(r.activeTierIndex).toBe(-1);
    expect(r.nextTier).toBeNull();
    expect(r.discountPercent).toBe(0);
    expect(r.totalNeighborhoodSavedCents).toBe(0);
  });

  it("applies base price below the first tier", () => {
    const r = calculatePoolPricing(1000, tiers, 4);
    expect(r.activePriceCents).toBe(1000);
    expect(r.activeTierIndex).toBe(-1);
    expect(r.nextTier).toEqual({ minUnits: 5, priceCents: 900, unitsRemaining: 1 });
  });

  it("activates tiers exactly at their boundaries", () => {
    expect(calculatePoolPricing(1000, tiers, 5).activePriceCents).toBe(900);
    expect(calculatePoolPricing(1000, tiers, 9).activePriceCents).toBe(900);
    expect(calculatePoolPricing(1000, tiers, 10).activePriceCents).toBe(800);
    expect(calculatePoolPricing(1000, tiers, 19).activeTierIndex).toBe(1);
    expect(calculatePoolPricing(1000, tiers, 20).activePriceCents).toBe(700);
    expect(calculatePoolPricing(1000, tiers, 20).activeTierIndex).toBe(2);
  });

  it("handles unsorted tiers input without mutating it", () => {
    const unsorted = [tiers[2], tiers[0], tiers[1]].flatMap((t) => (t ? [t] : []));
    const copy = [...unsorted];
    const r = calculatePoolPricing(1000, unsorted, 12);
    expect(r.activePriceCents).toBe(800);
    expect(r.activeTierIndex).toBe(1);
    expect(r.lowestTierPriceCents).toBe(700);
    expect(unsorted).toEqual(copy);
  });

  it("computes nextTier and unitsRemaining", () => {
    const r = calculatePoolPricing(1000, tiers, 7);
    expect(r.nextTier).toEqual({ minUnits: 10, priceCents: 800, unitsRemaining: 3 });
    expect(calculatePoolPricing(1000, tiers, 20).nextTier).toBeNull();
  });

  it("rounds discountPercent", () => {
    // 1000 -> 900 = 10%
    expect(calculatePoolPricing(1000, tiers, 5).discountPercent).toBe(10);
    // 300 -> 200 = 33.33% -> 33
    expect(
      calculatePoolPricing(300, [{ id: "a", minUnits: 1, priceCents: 200 }], 1).discountPercent
    ).toBe(33);
    // 300 -> 100 = 66.67% -> 67
    expect(
      calculatePoolPricing(300, [{ id: "a", minUnits: 1, priceCents: 100 }], 1).discountPercent
    ).toBe(67);
  });

  it("computes totalNeighborhoodSavedCents", () => {
    expect(calculatePoolPricing(1000, tiers, 10).totalNeighborhoodSavedCents).toBe(200 * 10);
    expect(calculatePoolPricing(1000, tiers, 4).totalNeighborhoodSavedCents).toBe(0);
  });

  it("treats claimedUnits 0 as base price with first tier as next", () => {
    const r = calculatePoolPricing(1000, tiers, 0);
    expect(r.activePriceCents).toBe(1000);
    expect(r.totalNeighborhoodSavedCents).toBe(0);
    expect(r.nextTier?.unitsRemaining).toBe(5);
  });

  it("treats negative claimedUnits like zero", () => {
    const r = calculatePoolPricing(1000, tiers, -3);
    expect(r.activePriceCents).toBe(1000);
    expect(r.totalNeighborhoodSavedCents).toBe(0);
    expect(r.nextTier?.unitsRemaining).toBe(5);
  });

  it("lowestTierPriceCents never exceeds base price", () => {
    const r = calculatePoolPricing(500, [{ id: "x", minUnits: 2, priceCents: 600 }], 5);
    expect(r.lowestTierPriceCents).toBe(500);
  });

  it("handles zero base price without NaN", () => {
    expect(calculatePoolPricing(0, [], 3).discountPercent).toBe(0);
  });
});
