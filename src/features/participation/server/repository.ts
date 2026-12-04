import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function runJoinPoolTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(fn, { isolationLevel: "Serializable" });
}

export async function findPoolForJoin(tx: Prisma.TransactionClient, slug: string) {
  return tx.pool.findUnique({
    where: { slug },
    select: {
      id: true,
      status: true,
      expiresAt: true,
      maxUnits: true,
      claimedUnits: true,
      supplier: { select: { verificationStatus: true } },
    },
  });
}

export async function incrementClaimedUnitsIfOpen(
  tx: Prisma.TransactionClient,
  poolId: string,
  maxUnits: number,
  units: number
): Promise<number> {
  const res = await tx.pool.updateMany({
    where: {
      id: poolId,
      status: "OPEN",
      claimedUnits: { lte: maxUnits - units },
    },
    data: { claimedUnits: { increment: units } },
  });
  return res.count;
}

export async function findPoolCapacity(tx: Prisma.TransactionClient, poolId: string) {
  return tx.pool.findUnique({
    where: { id: poolId },
    select: { maxUnits: true, claimedUnits: true },
  });
}

export async function isPickupCodeTaken(
  tx: Prisma.TransactionClient,
  pickupCode: string
): Promise<boolean> {
  const taken = await tx.participation.findUnique({
    where: { pickupCode },
    select: { id: true },
  });
  return taken !== null;
}

export async function createParticipationRecord(
  tx: Prisma.TransactionClient,
  data: {
    poolId: string;
    userId: string | null;
    neighborName: string;
    phone: string;
    units: number;
    pickupCode: string;
  }
) {
  return tx.participation.create({
    data,
    select: {
      id: true,
      neighborName: true,
      phone: true,
      units: true,
      pickupCode: true,
      createdAt: true,
    },
  });
}

export async function lockPoolIfFull(tx: Prisma.TransactionClient, poolId: string): Promise<void> {
  const fresh = await tx.pool.findUnique({
    where: { id: poolId },
    select: { claimedUnits: true, maxUnits: true },
  });
  if (fresh === null || fresh.claimedUnits !== fresh.maxUnits) {
    return;
  }
  const locked = await tx.pool.updateMany({
    where: { id: poolId, status: "OPEN" },
    data: { status: "LOCKED" },
  });
  if (locked.count > 0) {
    await tx.poolStatusLog.create({
      data: {
        poolId,
        fromStatus: "OPEN",
        toStatus: "LOCKED",
        note: "اكتمل العدد وأُغلقت الجمعية تلقائياً",
        actorRole: "SYSTEM",
      },
    });
  }
}

export async function findUserOrdersData(userId: string) {
  const [participations, createdPools] = await Promise.all([
    prisma.participation.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        neighborName: true,
        units: true,
        pickupCode: true,
        isPickedUp: true,
        pickedUpAt: true,
        createdAt: true,
        pool: {
          select: {
            id: true,
            slug: true,
            title: true,
            category: true,
            unitLabel: true,
            city: true,
            neighborhood: true,
            pickupPoint: true,
            pickupWindow: true,
            imageUrl: true,
            basePriceCents: true,
            maxUnits: true,
            claimedUnits: true,
            status: true,
            expiresAt: true,
            supplier: { select: { companyName: true } },
            tiers: {
              select: { id: true, minUnits: true, priceCents: true },
              orderBy: { minUnits: "asc" },
            },
            statusLogs: {
              select: {
                id: true,
                fromStatus: true,
                toStatus: true,
                note: true,
                createdAt: true,
              },
              orderBy: { createdAt: "desc" },
              take: 6,
            },
          },
        },
      },
    }),
    prisma.pool.findMany({
      where: { creatorId: userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
        unitLabel: true,
        city: true,
        neighborhood: true,
        pickupPoint: true,
        pickupWindow: true,
        imageUrl: true,
        basePriceCents: true,
        maxUnits: true,
        claimedUnits: true,
        status: true,
        expiresAt: true,
        createdAt: true,
        supplier: { select: { companyName: true } },
        tiers: {
          select: { id: true, minUnits: true, priceCents: true },
          orderBy: { minUnits: "asc" },
        },
        statusLogs: {
          select: {
            id: true,
            fromStatus: true,
            toStatus: true,
            note: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 6,
        },
      },
    }),
  ]);
  return { participations, createdPools };
}
