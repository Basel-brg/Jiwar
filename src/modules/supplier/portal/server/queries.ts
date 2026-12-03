import "server-only";
import { prisma } from "@/lib/prisma";
import { calculatePoolPricing } from "@/lib/pricing";
import type { ParticipantView, PoolView, ServiceView } from "../schemas";

const serviceSelect = {
  id: true,
  title: true,
  description: true,
  category: true,
  unitLabel: true,
  imageUrl: true,
  basePriceCents: true,
  maxUnits: true,
  isActive: true,
  createdAt: true,
  tiers: { select: { id: true, minUnits: true, priceCents: true }, orderBy: { minUnits: "asc" } },
} as const;

export { serviceSelect };

export function toServiceView(row: {
  id: string;
  title: string;
  description: string;
  category: ServiceView["category"];
  unitLabel: string;
  imageUrl: string;
  basePriceCents: number;
  maxUnits: number;
  isActive: boolean;
  createdAt: Date;
  tiers: { id: string; minUnits: number; priceCents: number }[];
}): ServiceView {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

export async function listSupplierServices(supplierId: string): Promise<ServiceView[]> {
  const rows = await prisma.supplierService.findMany({
    where: { supplierId },
    select: serviceSelect,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toServiceView);
}

export async function listSupplierPools(supplierId: string): Promise<PoolView[]> {
  const rows = await prisma.pool.findMany({
    where: { supplierId },
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      city: true,
      neighborhood: true,
      pickupPoint: true,
      unitLabel: true,
      claimedUnits: true,
      maxUnits: true,
      basePriceCents: true,
      expiresAt: true,
      tiers: { select: { id: true, minUnits: true, priceCents: true } },
      participations: { select: { isPickedUp: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((p) => {
    const pricing = calculatePoolPricing(p.basePriceCents, p.tiers, p.claimedUnits);
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      status: p.status,
      city: p.city,
      neighborhood: p.neighborhood,
      pickupPoint: p.pickupPoint,
      unitLabel: p.unitLabel,
      claimedUnits: p.claimedUnits,
      maxUnits: p.maxUnits,
      basePriceCents: p.basePriceCents,
      activePriceCents: pricing.activePriceCents,
      discountPercent: pricing.discountPercent,
      expiresAt: p.expiresAt.toISOString(),
      participantsCount: p.participations.length,
      pickedUpCount: p.participations.filter((x) => x.isPickedUp).length,
    };
  });
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, "");
  if (digits.length < 8) return "***";
  return `${digits.slice(0, 4)}***${digits.slice(-3)}`;
}

/** Returns null when the pool does not exist OR is not owned by the supplier. */
export async function listPoolParticipants(
  supplierId: string,
  poolId: string
): Promise<ParticipantView[] | null> {
  const pool = await prisma.pool.findFirst({
    where: { id: poolId, supplierId },
    select: {
      participations: {
        select: {
          id: true,
          neighborName: true,
          phone: true,
          units: true,
          pickupCode: true,
          isPickedUp: true,
          pickedUpAt: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (pool === null) return null;
  return pool.participations.map((x) => ({
    id: x.id,
    neighborName: x.neighborName,
    maskedPhone: maskPhone(x.phone),
    units: x.units,
    pickupCode: x.pickupCode,
    isPickedUp: x.isPickedUp,
    pickedUpAt: x.pickedUpAt === null ? null : x.pickedUpAt.toISOString(),
  }));
}

export async function getSupplierProfile(supplierId: string) {
  const s = await prisma.supplier.findFirst({
    where: { id: supplierId },
    select: {
      companyName: true,
      verificationStatus: true,
      rejectionReason: true,
      verifiedAt: true,
      createdAt: true,
      documents: {
        select: { id: true, docType: true, title: true, fileSizeBytes: true, uploadedAt: true },
        orderBy: { uploadedAt: "desc" },
      },
    },
  });
  if (s === null) return null;
  return {
    companyName: s.companyName,
    status: s.verificationStatus,
    rejectionReason: s.rejectionReason,
    verifiedAt: s.verifiedAt === null ? null : s.verifiedAt.toISOString(),
    createdAt: s.createdAt.toISOString(),
    documents: s.documents.map((d) => ({
      id: d.id,
      docType: d.docType,
      title: d.title,
      fileSizeBytes: d.fileSizeBytes,
      uploadedAt: d.uploadedAt.toISOString(),
    })),
  };
}
