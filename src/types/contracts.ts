export type PoolCategory = "SOLAR" | "FUEL" | "GROCERIES" | "UNIVERSITY";

export type PoolStatus = "OPEN" | "LOCKED" | "SHIPPING" | "DELIVERED";

export type SupplierVerificationStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

export interface PriceTierContract {
  id: string;
  minUnits: number;
  priceCents: number;
}

export interface ComputedPricingSummary {
  basePriceCents: number;
  activePriceCents: number;
  lowestTierPriceCents: number;
  discountPercent: number;
  totalNeighborhoodSavedCents: number;
  activeTierIndex: number;
  nextTier: {
    minUnits: number;
    priceCents: number;
    unitsRemaining: number;
  } | null;
}

export interface PoolSummaryCardContract {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: PoolCategory;
  unitLabel: string;
  city: string;
  neighborhood: string;
  pickupPoint: string;
  supplierId: string;
  supplierName: string;
  supplierVerified: boolean;
  imageUrl: string;
  basePriceCents: number;
  maxUnits: number;
  claimedUnits: number;
  status: PoolStatus;
  expiresAt: string;
  tiers: PriceTierContract[];
  pricing: ComputedPricingSummary;
}
