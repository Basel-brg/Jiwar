import type { ComputedPricingSummary, PriceTierContract } from "@/types/contracts";

export function calculatePoolPricing(
  basePriceCents: number,
  tiers: readonly PriceTierContract[],
  claimedUnits: number
): ComputedPricingSummary {
  const sortedTiers = [...tiers].sort((a, b) => a.minUnits - b.minUnits);
  const effectiveUnits = Math.max(0, claimedUnits);

  let activePriceCents = basePriceCents;
  let activeTierIndex = -1;

  for (let i = 0; i < sortedTiers.length; i += 1) {
    const tier = sortedTiers[i];
    if (tier !== undefined && effectiveUnits >= tier.minUnits) {
      activePriceCents = tier.priceCents;
      activeTierIndex = i;
    }
  }

  const lastTier = sortedTiers[sortedTiers.length - 1];
  const lowestTierPriceCents =
    lastTier !== undefined ? Math.min(basePriceCents, lastTier.priceCents) : basePriceCents;

  const nextTierCandidate = sortedTiers.find((t) => t.minUnits > effectiveUnits);
  const nextTier =
    nextTierCandidate !== undefined
      ? {
          minUnits: nextTierCandidate.minUnits,
          priceCents: nextTierCandidate.priceCents,
          unitsRemaining: Math.max(1, nextTierCandidate.minUnits - effectiveUnits),
        }
      : null;

  const savedPerUnit = Math.max(0, basePriceCents - activePriceCents);
  const discountPercent =
    basePriceCents > 0 ? Math.round((savedPerUnit / basePriceCents) * 100) : 0;
  const totalNeighborhoodSavedCents = savedPerUnit * effectiveUnits;

  return {
    basePriceCents,
    activePriceCents,
    lowestTierPriceCents,
    discountPercent,
    totalNeighborhoodSavedCents,
    activeTierIndex,
    nextTier,
  };
}

export function formatUsdFromCents(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}
