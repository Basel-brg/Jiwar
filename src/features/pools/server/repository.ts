import "server-only";
import type { PoolCategory, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  availableServiceSelect,
  poolDetailSelect,
  poolSummarySelect,
  type AvailableServiceRow,
  type PoolDetailRow,
  type PoolSummaryRow,
} from "./mappers";

export type PoolDbClient = Prisma.TransactionClient | typeof prisma;

export async function findPools(
  where: Prisma.PoolWhereInput,
  orderBy: Prisma.PoolOrderByWithRelationInput
): Promise<PoolSummaryRow[]> {
  return prisma.pool.findMany({
    where,
    select: poolSummarySelect,
    orderBy,
    take: 60,
  });
}

/** Public pool lookup: pools of non-APPROVED suppliers are never exposed. */
export async function findPoolBySlug(
  slug: string,
  client: PoolDbClient = prisma
): Promise<PoolDetailRow | null> {
  return client.pool.findFirst({
    where: { slug, supplier: { verificationStatus: "APPROVED" } },
    select: poolDetailSelect,
  });
}

/**
 * Atomically moves every OPEN pool past its deadline to EXPIRED and logs the transition.
 * Each pool is updated with a guarded `updateMany` so concurrent callers never double-log.
 * Returns the number of pools expired.
 */
export async function expireOpenPoolsPastDeadline(note: string): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const stale = await tx.pool.findMany({
      where: { status: "OPEN", expiresAt: { lte: now } },
      select: { id: true },
    });
    let expired = 0;
    for (const pool of stale) {
      const res = await tx.pool.updateMany({
        where: { id: pool.id, status: "OPEN", expiresAt: { lte: now } },
        data: { status: "EXPIRED" },
      });
      if (res.count > 0) {
        expired += 1;
        await tx.poolStatusLog.create({
          data: {
            poolId: pool.id,
            fromStatus: "OPEN",
            toStatus: "EXPIRED",
            note,
            actorRole: "SYSTEM",
          },
          select: { id: true },
        });
      }
    }
    return expired;
  });
}

export async function findActivePoolCandidates(
  params: { serviceId: string; category: PoolCategory; normalizedLocationKey: string },
  client: PoolDbClient = prisma
): Promise<PoolSummaryRow[]> {
  return client.pool.findMany({
    where: {
      normalizedLocationKey: params.normalizedLocationKey,
      status: "OPEN",
      expiresAt: { gt: new Date() },
      OR: [{ serviceId: params.serviceId }, { category: params.category }],
    },
    select: poolSummarySelect,
    orderBy: { expiresAt: "asc" },
    take: 50,
  });
}

export async function findApprovedActiveService(
  serviceId: string,
  client: PoolDbClient = prisma
): Promise<AvailableServiceRow | null> {
  return client.supplierService.findFirst({
    where: {
      id: serviceId,
      isActive: true,
      supplier: { verificationStatus: "APPROVED" },
    },
    select: availableServiceSelect,
  });
}

export async function createPoolRecord(
  client: PoolDbClient,
  data: Prisma.PoolUncheckedCreateInput
): Promise<PoolDetailRow> {
  return client.pool.create({
    data,
    select: poolDetailSelect,
  });
}

export async function withSerializableTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(fn, { isolationLevel: "Serializable" });
}
