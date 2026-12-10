import "server-only";
import type { PoolCategory, PoolStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { LegalDocumentInput } from "../schemas";

export const portalServiceSelect = {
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

export async function findApprovedSuppliersWithServices(category?: PoolCategory) {
  return prisma.supplier.findMany({
    where: {
      verificationStatus: "APPROVED",
      services: {
        some: {
          isActive: true,
          ...(category !== undefined ? { category } : {}),
        },
      },
    },
    orderBy: { verifiedAt: "desc" },
    select: {
      id: true,
      companyName: true,
      bio: true,
      citiesCovered: true,
      verifiedAt: true,
      services: {
        where: {
          isActive: true,
          ...(category !== undefined ? { category } : {}),
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          supplierId: true,
          title: true,
          description: true,
          category: true,
          unitLabel: true,
          imageUrl: true,
          basePriceCents: true,
          maxUnits: true,
          tiers: {
            orderBy: { minUnits: "asc" },
            select: { id: true, minUnits: true, priceCents: true },
          },
        },
      },
    },
  });
}

export async function findAccountUserByEmail(email: string) {
  return prisma.accountUser.findUnique({
    where: { email },
    select: { id: true },
  });
}

export async function createSupplierAccountTransaction(input: {
  email: string;
  passwordHash: string;
  companyName: string;
  contactName: string;
  phone: string;
  citiesCovered: string[];
  bio: string;
  documents: {
    docType: LegalDocumentInput["docType"];
    title: string;
    fileUrl: string;
    mimeType: string;
    fileSizeBytes: number;
  }[];
}): Promise<string> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.accountUser.create({
      data: { email: input.email, passwordHash: input.passwordHash, role: "SUPPLIER" },
      select: { id: true },
    });
    await tx.supplier.create({
      data: {
        userId: user.id,
        companyName: input.companyName,
        contactName: input.contactName,
        phone: input.phone,
        citiesCovered: input.citiesCovered,
        bio: input.bio,
        verificationStatus: "PENDING",
        documents: { create: input.documents },
      },
      select: { id: true },
    });
    return user.id;
  });
}

export async function uploadSupplierDocumentTransaction(
  supplierId: string,
  doc: LegalDocumentInput
) {
  return prisma.$transaction(async (tx) => {
    const created = await tx.legalDocument.create({
      data: {
        supplierId,
        docType: doc.docType,
        title: doc.title,
        fileUrl: doc.fileDataUrl,
        mimeType: doc.mimeType,
        fileSizeBytes: doc.fileSizeBytes,
      },
      select: { id: true, docType: true, title: true, fileSizeBytes: true, uploadedAt: true },
    });
    // A re-upload after rejection sends the application back to review.
    await tx.supplier.updateMany({
      where: { id: supplierId, verificationStatus: "REJECTED" },
      data: { verificationStatus: "PENDING", rejectionReason: null },
    });
    return created;
  });
}

export async function findSupplierServices(supplierId: string) {
  return prisma.supplierService.findMany({
    where: { supplierId },
    select: portalServiceSelect,
    orderBy: { createdAt: "desc" },
  });
}

export async function createSupplierServiceRecord(
  supplierId: string,
  data: {
    title: string;
    description: string;
    category: PoolCategory;
    unitLabel: string;
    imageUrl: string;
    basePriceCents: number;
    maxUnits: number;
    isActive: boolean;
    tiers: { minUnits: number; priceCents: number }[];
  }
) {
  return prisma.supplierService.create({
    data: {
      supplierId,
      title: data.title,
      description: data.description,
      category: data.category,
      unitLabel: data.unitLabel,
      imageUrl: data.imageUrl,
      basePriceCents: data.basePriceCents,
      maxUnits: data.maxUnits,
      isActive: data.isActive,
      tiers: { create: data.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents })) },
    },
    select: portalServiceSelect,
  });
}

export async function findSupplierServiceById(id: string, supplierId: string) {
  return prisma.supplierService.findFirst({
    where: { id, supplierId },
    select: portalServiceSelect,
  });
}

export async function updateSupplierServiceTransaction(
  id: string,
  supplierId: string,
  data: {
    title: string;
    description: string;
    category: PoolCategory;
    unitLabel: string;
    imageUrl: string;
    basePriceCents: number;
    maxUnits: number;
    isActive: boolean;
    tiers: { minUnits: number; priceCents: number }[];
  },
  replaceTiers: boolean
) {
  return prisma.$transaction(async (tx) => {
    const res = await tx.supplierService.updateMany({
      where: { id, supplierId },
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        unitLabel: data.unitLabel,
        imageUrl: data.imageUrl,
        basePriceCents: data.basePriceCents,
        maxUnits: data.maxUnits,
        isActive: data.isActive,
      },
    });
    if (res.count === 0) return null;
    if (replaceTiers) {
      await tx.servicePriceTier.deleteMany({
        where: { serviceId: id, service: { supplierId } },
      });
      await tx.servicePriceTier.createMany({
        data: data.tiers.map((t) => ({
          serviceId: id,
          minUnits: t.minUnits,
          priceCents: t.priceCents,
        })),
      });
    }
    return tx.supplierService.findFirst({
      where: { id, supplierId },
      select: portalServiceSelect,
    });
  });
}

export async function findSupplierPools(supplierId: string) {
  return prisma.pool.findMany({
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
}

export async function findSupplierPoolParticipants(supplierId: string, poolId: string) {
  return prisma.pool.findFirst({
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
}

export async function findSupplierPoolStatus(id: string, supplierId: string) {
  return prisma.pool.findFirst({
    where: { id, supplierId },
    select: { status: true },
  });
}

export async function advanceSupplierPoolStatusTransaction(
  id: string,
  supplierId: string,
  fromStatus: PoolStatus,
  toStatus: "SHIPPING" | "DELIVERED",
  note: string
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const res = await tx.pool.updateMany({
      where: { id, supplierId, status: fromStatus },
      data: { status: toStatus },
    });
    if (res.count === 0) return false;
    await tx.poolStatusLog.create({
      data: {
        poolId: id,
        fromStatus,
        toStatus,
        note,
        actorRole: "SUPPLIER",
      },
    });
    return true;
  });
}

export async function findParticipationForSupplierPickup(pickupCode: string, supplierId: string) {
  return prisma.participation.findFirst({
    where: { pickupCode, pool: { supplierId } },
    select: {
      id: true,
      poolId: true,
      neighborName: true,
      units: true,
      isPickedUp: true,
      pool: { select: { status: true } },
    },
  });
}

export async function markParticipationPickedUp(
  participationId: string,
  supplierId: string,
  pickedUpAt: Date
): Promise<number> {
  const res = await prisma.participation.updateMany({
    where: { id: participationId, isPickedUp: false, pool: { supplierId } },
    data: { isPickedUp: true, pickedUpAt },
  });
  return res.count;
}

export async function findSupplierProfileById(supplierId: string) {
  return prisma.supplier.findFirst({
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
}
