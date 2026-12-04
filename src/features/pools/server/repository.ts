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

export async function findPoolBySlug(
  slug: string,
  client: PoolDbClient = prisma
): Promise<PoolDetailRow | null> {
  return client.pool.findUnique({ where: { slug }, select: poolDetailSelect });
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
