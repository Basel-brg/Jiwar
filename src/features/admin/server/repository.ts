import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { poolStatusWhere } from "@/lib/pool-status";
import type { PoolStatusValue, SupplierStatusValue } from "../types";

export const adminTierSelect = { id: true, minUnits: true, priceCents: true } as const;

export async function runAdminTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(fn);
}

// ---------- Overview ----------

export async function fetchOverviewMetrics() {
  return Promise.all([
    prisma.pool.findMany({
      select: {
        status: true,
        expiresAt: true,
        basePriceCents: true,
        claimedUnits: true,
        tiers: { select: { id: true, minUnits: true, priceCents: true } },
      },
    }),
    prisma.supplier.count({ where: { verificationStatus: "APPROVED" } }),
    prisma.supplier.count({ where: { verificationStatus: "PENDING" } }),
    prisma.participation.aggregate({ _count: { _all: true }, _sum: { units: true } }),
    prisma.participation.count({
      where: { pool: { status: { in: ["SHIPPING", "DELIVERED"] } } },
    }),
    prisma.participation.count({
      where: { isPickedUp: true, pool: { status: { in: ["SHIPPING", "DELIVERED"] } } },
    }),
  ]);
}

export async function countPendingSuppliers(): Promise<number> {
  return prisma.supplier.count({ where: { verificationStatus: "PENDING" } });
}

// ---------- Suppliers ----------

export async function findAdminSuppliers(status?: SupplierStatusValue | "ALL") {
  return prisma.supplier.findMany({
    where: status === undefined || status === "ALL" ? {} : { verificationStatus: status },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      companyName: true,
      contactName: true,
      phone: true,
      citiesCovered: true,
      verificationStatus: true,
      rejectionReason: true,
      createdAt: true,
      user: { select: { email: true } },
      _count: { select: { documents: true } },
    },
  });
}

export async function findAdminSupplierDetail(id: string) {
  return prisma.supplier.findUnique({
    where: { id },
    select: {
      id: true,
      companyName: true,
      contactName: true,
      phone: true,
      bio: true,
      citiesCovered: true,
      verificationStatus: true,
      rejectionReason: true,
      verifiedAt: true,
      createdAt: true,
      user: { select: { email: true } },
      documents: {
        orderBy: { uploadedAt: "desc" },
        select: {
          id: true,
          docType: true,
          title: true,
          mimeType: true,
          fileSizeBytes: true,
          uploadedAt: true,
          fileUrl: true,
        },
      },
    },
  });
}

export async function findSupplierStatusInTx(tx: Prisma.TransactionClient, id: string) {
  return tx.supplier.findUnique({
    where: { id },
    select: { verificationStatus: true },
  });
}

export async function updateSupplierVerificationInTx(
  tx: Prisma.TransactionClient,
  id: string,
  data: {
    verificationStatus: SupplierStatusValue;
    verifiedAt?: Date;
    rejectionReason: string | null;
  }
): Promise<void> {
  await tx.supplier.update({
    where: { id },
    data,
    select: { id: true },
  });
}

// ---------- Pools & Services ----------

export async function findAdminPools(filters: {
  q?: string;
  status?: PoolStatusValue;
  city?: string;
}) {
  return prisma.pool.findMany({
    where: {
      AND: filters.status === undefined ? undefined : [poolStatusWhere(filters.status)],
      city: filters.city,
      OR:
        filters.q === undefined
          ? undefined
          : [
              { title: { contains: filters.q, mode: "insensitive" } },
              { neighborhood: { contains: filters.q, mode: "insensitive" } },
            ],
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      slug: true,
      title: true,
      category: true,
      city: true,
      neighborhood: true,
      status: true,
      basePriceCents: true,
      maxUnits: true,
      claimedUnits: true,
      expiresAt: true,
      supplier: { select: { companyName: true } },
      tiers: { select: adminTierSelect },
    },
  });
}

export async function findAdminPoolDetail(id: string) {
  return prisma.pool.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      serviceId: true,
      title: true,
      description: true,
      category: true,
      unitLabel: true,
      imageUrl: true,
      city: true,
      neighborhood: true,
      pickupPoint: true,
      pickupWindow: true,
      basePriceCents: true,
      maxUnits: true,
      claimedUnits: true,
      status: true,
      expiresAt: true,
      supplier: { select: { companyName: true } },
      tiers: { orderBy: { minUnits: "asc" }, select: adminTierSelect },
      statusLogs: {
        orderBy: { createdAt: "desc" },
        select: { id: true, fromStatus: true, toStatus: true, note: true, createdAt: true },
      },
      participations: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          neighborName: true,
          phone: true,
          units: true,
          pickupCode: true,
          isPickedUp: true,
          pickedUpAt: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function findActiveApprovedServices() {
  return prisma.supplierService.findMany({
    where: { isActive: true, supplier: { verificationStatus: "APPROVED" } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      unitLabel: true,
      imageUrl: true,
      basePriceCents: true,
      maxUnits: true,
      supplier: { select: { companyName: true } },
      tiers: { orderBy: { minUnits: "asc" }, select: adminTierSelect },
    },
  });
}

export async function findApprovedServiceInTx(tx: Prisma.TransactionClient, serviceId: string) {
  return tx.supplierService.findFirst({
    where: { id: serviceId, isActive: true, supplier: { verificationStatus: "APPROVED" } },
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
      tiers: { orderBy: { minUnits: "asc" }, select: adminTierSelect },
    },
  });
}

export async function createAdminPoolInTx(
  tx: Prisma.TransactionClient,
  data: Prisma.PoolUncheckedCreateInput
): Promise<{ id: string; slug: string }> {
  return tx.pool.create({
    data,
    select: { id: true, slug: true },
  });
}

export async function findPoolForUpdateInTx(tx: Prisma.TransactionClient, id: string) {
  return tx.pool.findUnique({
    where: { id },
    select: {
      city: true,
      neighborhood: true,
      claimedUnits: true,
      maxUnits: true,
      basePriceCents: true,
      status: true,
      tiers: { select: { minUnits: true, priceCents: true } },
    },
  });
}

export async function updatePoolIfCapacityValidInTx(
  tx: Prisma.TransactionClient,
  id: string,
  nextMax: number,
  data: Prisma.PoolUpdateManyMutationInput
): Promise<number> {
  const res = await tx.pool.updateMany({
    where: { id, claimedUnits: { lte: nextMax } },
    data,
  });
  return res.count;
}

export async function findPoolTierBoundsInTx(tx: Prisma.TransactionClient, id: string) {
  return tx.pool.findUnique({
    where: { id },
    select: {
      basePriceCents: true,
      maxUnits: true,
      claimedUnits: true,
      tiers: { select: { minUnits: true, priceCents: true } },
    },
  });
}

export async function replacePoolTiersInTx(
  tx: Prisma.TransactionClient,
  id: string,
  tiers: { minUnits: number; priceCents: number }[]
): Promise<void> {
  await tx.priceTier.deleteMany({ where: { poolId: id } });
  if (tiers.length > 0) {
    await tx.priceTier.createMany({
      data: tiers.map((t) => ({ poolId: id, minUnits: t.minUnits, priceCents: t.priceCents })),
    });
  }
}

export async function findPoolIdById(id: string) {
  return prisma.pool.findUnique({
    where: { id },
    select: { id: true, _count: { select: { participations: true } } },
  });
}

export async function deletePoolById(id: string): Promise<void> {
  await prisma.pool.delete({ where: { id }, select: { id: true } });
}

export async function findPoolStatusInTx(tx: Prisma.TransactionClient, id: string) {
  return tx.pool.findUnique({
    where: { id },
    select: { status: true, claimedUnits: true, maxUnits: true, expiresAt: true },
  });
}

export async function setPoolStatusWithLogInTx(
  tx: Prisma.TransactionClient,
  id: string,
  fromStatus: PoolStatusValue,
  toStatus: PoolStatusValue,
  note: string
): Promise<boolean> {
  // Guarded on the previous status so a concurrent transition can never be silently overwritten.
  const res = await tx.pool.updateMany({
    where: { id, status: fromStatus },
    data: { status: toStatus },
  });
  if (res.count === 0) return false;
  await tx.poolStatusLog.create({
    data: { poolId: id, fromStatus, toStatus, note, actorRole: "ADMIN" },
    select: { id: true },
  });
  return true;
}

export async function findAdminPoolParticipants(poolId: string) {
  return prisma.pool.findUnique({
    where: { id: poolId },
    select: {
      participations: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          neighborName: true,
          phone: true,
          units: true,
          pickupCode: true,
          isPickedUp: true,
          pickedUpAt: true,
          createdAt: true,
        },
      },
    },
  });
}

// ---------- Pickups & Participations ----------

export async function findParticipationByPickupCode(code: string) {
  return prisma.participation.findUnique({
    where: { pickupCode: code },
    select: {
      id: true,
      neighborName: true,
      phone: true,
      units: true,
      pickupCode: true,
      isPickedUp: true,
      pickedUpAt: true,
      createdAt: true,
      pool: {
        select: {
          id: true,
          title: true,
          city: true,
          neighborhood: true,
          pickupPoint: true,
          status: true,
        },
      },
    },
  });
}

export async function findParticipationPickupStateInTx(
  tx: Prisma.TransactionClient,
  code: string
) {
  return tx.participation.findUnique({
    where: { pickupCode: code },
    select: { id: true, isPickedUp: true },
  });
}

export async function markParticipationPickedUpAdminInTx(
  tx: Prisma.TransactionClient,
  id: string
): Promise<number> {
  const res = await tx.participation.updateMany({
    where: { id, isPickedUp: false },
    data: { isPickedUp: true, pickedUpAt: new Date() },
  });
  return res.count;
}

export async function findParticipationForCancelInTx(
  tx: Prisma.TransactionClient,
  id: string
) {
  return tx.participation.findUnique({
    where: { id },
    select: {
      id: true,
      units: true,
      isPickedUp: true,
      neighborName: true,
      pool: { select: { id: true, status: true, claimedUnits: true, maxUnits: true } },
    },
  });
}

export async function deleteParticipationAndReopenIfNeededInTx(
  tx: Prisma.TransactionClient,
  participation: {
    id: string;
    units: number;
    neighborName: string;
    poolId: string;
  }
): Promise<void> {
  await tx.participation.delete({ where: { id: participation.id }, select: { id: true } });
  const updated = await tx.pool.update({
    where: { id: participation.poolId },
    data: { claimedUnits: { decrement: participation.units } },
    select: { claimedUnits: true, maxUnits: true, status: true },
  });
  const reopen = updated.status === "LOCKED" && updated.claimedUnits < updated.maxUnits;
  if (reopen) {
    await tx.pool.update({
      where: { id: participation.poolId },
      data: { status: "OPEN" },
      select: { id: true },
    });
    await tx.poolStatusLog.create({
      data: {
        poolId: participation.poolId,
        fromStatus: "LOCKED",
        toStatus: "OPEN",
        note: `أُعيد فتح الجمعية بعد إلغاء مشاركة (${participation.neighborName}) من قِبل الإدارة`,
        actorRole: "ADMIN",
      },
      select: { id: true },
    });
  }
}
