export type PoolStatusValue = "OPEN" | "LOCKED" | "SHIPPING" | "DELIVERED" | "EXPIRED";
export type PoolCategoryValue = "SOLAR" | "FUEL" | "GROCERIES" | "UNIVERSITY";
export type SupplierStatusValue = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

export interface OverviewData {
  totalSavedCents: number;
  poolsByStatus: Record<PoolStatusValue, number>;
  totalPools: number;
  approvedSuppliers: number;
  pendingSuppliers: number;
  pickupRatePercent: number | null;
  pickedUpCount: number;
  eligibleParticipations: number;
  totalParticipants: number;
  totalUnits: number;
}

export interface SupplierListItem {
  id: string;
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  citiesCovered: string[];
  verificationStatus: SupplierStatusValue;
  rejectionReason: string | null;
  createdAt: string;
  documentsCount: number;
}

export interface LegalDocumentView {
  id: string;
  docType: "COMMERCIAL_REGISTRY" | "OPERATING_LICENSE" | "TAX_ID";
  title: string;
  mimeType: string;
  fileSizeBytes: number;
  uploadedAt: string;
  fileDataUrl: string;
}

export interface SupplierDetail extends SupplierListItem {
  bio: string;
  verifiedAt: string | null;
  documents: LegalDocumentView[];
}

export interface TierView {
  minUnits: number;
  priceCents: number;
}

export interface PoolListItem {
  id: string;
  slug: string;
  title: string;
  category: PoolCategoryValue;
  city: string;
  neighborhood: string;
  supplierName: string;
  status: PoolStatusValue;
  basePriceCents: number;
  activePriceCents: number;
  maxUnits: number;
  claimedUnits: number;
  expiresAt: string;
}

export interface ParticipationView {
  id: string;
  neighborName: string;
  phone: string;
  units: number;
  pickupCode: string;
  isPickedUp: boolean;
  pickedUpAt: string | null;
  createdAt: string;
}

export interface StatusLogView {
  id: string;
  fromStatus: PoolStatusValue | null;
  toStatus: PoolStatusValue;
  note: string;
  createdAt: string;
}

export interface PoolDetail {
  id: string;
  slug: string;
  serviceId: string;
  title: string;
  description: string;
  category: PoolCategoryValue;
  unitLabel: string;
  imageUrl: string;
  city: string;
  neighborhood: string;
  pickupPoint: string;
  pickupWindow: string | null;
  basePriceCents: number;
  maxUnits: number;
  claimedUnits: number;
  status: PoolStatusValue;
  expiresAt: string;
  supplierName: string;
  tiers: TierView[];
  statusLogs: StatusLogView[];
  participations: ParticipationView[];
}

export interface ServiceOption {
  id: string;
  supplierName: string;
  title: string;
  description: string;
  category: PoolCategoryValue;
  unitLabel: string;
  imageUrl: string;
  basePriceCents: number;
  maxUnits: number;
  tiers: TierView[];
}

export interface PickupLookupResult {
  participation: ParticipationView;
  pool: {
    id: string;
    title: string;
    city: string;
    neighborhood: string;
    pickupPoint: string;
    status: PoolStatusValue;
  };
}
