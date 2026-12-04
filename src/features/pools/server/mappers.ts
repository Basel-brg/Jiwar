import "server-only";
import type { Prisma } from "@prisma/client";
import { calculatePoolPricing } from "@/lib/pricing";
import { effectivePoolStatus } from "@/lib/pool-status";
import { abbreviateNeighborName } from "@/lib/pickup-code";
import type {
  PoolDetailContract,
  PoolSummaryCardContract,
} from "@/types/contracts";

export const poolSummarySelect = {
  id: true,
  slug: true,
  serviceId: true,
  title: true,
  description: true,
  category: true,
  unitLabel: true,
  city: true,
  neighborhood: true,
  pickupPoint: true,
  supplierId: true,
  imageUrl: true,
  basePriceCents: true,
  maxUnits: true,
  claimedUnits: true,
  status: true,
  expiresAt: true,
  supplier: { select: { companyName: true, verificationStatus: true } },
  tiers: {
    select: { id: true, minUnits: true, priceCents: true },
    orderBy: { minUnits: "asc" },
  },
} satisfies Prisma.PoolSelect;

export const poolDetailSelect = {
  ...poolSummarySelect,
  normalizedLocationKey: true,
  createdAt: true,
  participations: {
    select: { id: true, neighborName: true, units: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  },
  statusLogs: {
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      note: true,
      actorRole: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.PoolSelect;

export const availableServiceSelect = {
  id: true,
  supplierId: true,
  title: true,
  description: true,
  category: true,
  unitLabel: true,
  imageUrl: true,
  basePriceCents: true,
  maxUnits: true,
  tiers: { select: { minUnits: true, priceCents: true } },
} satisfies Prisma.SupplierServiceSelect;

export type PoolSummaryRow = Prisma.PoolGetPayload<{ select: typeof poolSummarySelect }>;
export type PoolDetailRow = Prisma.PoolGetPayload<{ select: typeof poolDetailSelect }>;
export type AvailableServiceRow = Prisma.SupplierServiceGetPayload<{
  select: typeof availableServiceSelect;
}>;

export function toPoolSummary(row: PoolSummaryRow): PoolSummaryCardContract {
  const tiers = row.tiers.map((t) => ({
    id: t.id,
    minUnits: t.minUnits,
    priceCents: t.priceCents,
  }));
  return {
    id: row.id,
    slug: row.slug,
    serviceId: row.serviceId,
    title: row.title,
    description: row.description,
    category: row.category,
    unitLabel: row.unitLabel,
    city: row.city,
    neighborhood: row.neighborhood,
    pickupPoint: row.pickupPoint,
    supplierId: row.supplierId,
    supplierName: row.supplier.companyName,
    supplierVerified: row.supplier.verificationStatus === "APPROVED",
    imageUrl: row.imageUrl,
    basePriceCents: row.basePriceCents,
    maxUnits: row.maxUnits,
    claimedUnits: row.claimedUnits,
    status: effectivePoolStatus(row.status, row.expiresAt),
    expiresAt: row.expiresAt.toISOString(),
    tiers,
    pricing: calculatePoolPricing(row.basePriceCents, tiers, row.claimedUnits),
  };
}

export function toPoolDetail(row: PoolDetailRow): PoolDetailContract {
  return {
    ...toPoolSummary(row),
    serviceId: row.serviceId,
    normalizedLocationKey: row.normalizedLocationKey,
    createdAt: row.createdAt.toISOString(),
    participants: row.participations.map((p) => ({
      id: p.id,
      displayName: abbreviateNeighborName(p.neighborName),
      units: p.units,
      createdAt: p.createdAt.toISOString(),
    })),
    statusLogs: row.statusLogs.map((l) => ({
      id: l.id,
      fromStatus: l.fromStatus,
      toStatus: l.toStatus,
      note: l.note,
      actorRole: l.actorRole,
      createdAt: l.createdAt.toISOString(),
    })),
  };
}
