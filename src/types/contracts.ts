export type UserRole = "SUPPLIER" | "ADMIN";

export type PoolCategory = "SOLAR" | "FUEL" | "GROCERIES" | "UNIVERSITY";

export type PoolStatus = "OPEN" | "LOCKED" | "SHIPPING" | "DELIVERED" | "EXPIRED";

export type SupplierVerificationStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

export type LegalDocumentType =
  | "COMMERCIAL_REGISTRY"
  | "OPERATING_LICENSE"
  | "TAX_ID";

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
  serviceId?: string;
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

export interface PublicParticipantContract {
  id: string;
  displayName: string;
  units: number;
  createdAt: string;
}

export interface PoolStatusLogContract {
  id: string;
  fromStatus: PoolStatus | null;
  toStatus: PoolStatus;
  note: string;
  actorRole: string;
  createdAt: string;
}

export interface PoolDetailContract extends PoolSummaryCardContract {
  serviceId: string;
  normalizedLocationKey: string;
  createdAt: string;
  participants: PublicParticipantContract[];
  statusLogs: PoolStatusLogContract[];
}

export type DuplicateConflictType = "SAME_SERVICE" | "SAME_CATEGORY";

export interface DuplicatePoolCheckResultContract {
  hasConflict: boolean;
  conflictType: DuplicateConflictType | null;
  normalizedLocationKey: string;
  message: string | null;
  existingPool: PoolSummaryCardContract | null;
}

export interface CreatePoolPayloadContract {
  serviceId: string;
  city: string;
  neighborhood: string;
  pickupPoint: string;
  expiresInHours?: number;
  confirmDistinctService?: boolean;
}

export interface JoinPoolPayloadContract {
  neighborName: string;
  phone: string;
  units: number;
}

export interface JoinPoolResultContract {
  participation: {
    id: string;
    neighborName: string;
    maskedPhone: string;
    units: number;
    pickupCode: string;
    createdAt: string;
  };
  pool: PoolDetailContract;
}

export interface TrackLookupContract {
  pickupCode: string;
  neighborName: string;
  maskedPhone: string;
  units: number;
  isPickedUp: boolean;
  pickedUpAt: string | null;
  createdAt: string;
  unitPriceCents: number;
  totalAmountCents: number;
  totalSavedByNeighborCents: number;
  pool: {
    id: string;
    slug: string;
    title: string;
    category: PoolCategory;
    unitLabel: string;
    city: string;
    neighborhood: string;
    pickupPoint: string;
    supplierName: string;
    supplierVerified: boolean;
    status: PoolStatus;
    claimedUnits: number;
    maxUnits: number;
    basePriceCents: number;
    expiresAt: string;
    pricing: ComputedPricingSummary;
    statusLogs: PoolStatusLogContract[];
  };
}

export interface PublicSupplierServiceContract {
  id: string;
  supplierId: string;
  title: string;
  description: string;
  category: PoolCategory;
  unitLabel: string;
  imageUrl: string;
  basePriceCents: number;
  maxUnits: number;
  lowestTierPriceCents: number;
  tiers: PriceTierContract[];
}

export interface PublicSupplierContract {
  id: string;
  companyName: string;
  bio: string;
  citiesCovered: string[];
  verifiedAt: string | null;
  services: PublicSupplierServiceContract[];
}

export interface ApiErrorBodyContract {
  code: string;
  message: string;
  correlationId?: string;
  details?: unknown;
  existingPool?: PoolSummaryCardContract;
}

export interface ApiErrorResponseContract {
  error: ApiErrorBodyContract;
}
