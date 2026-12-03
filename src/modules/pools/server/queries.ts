import "server-only";
import { randomInt } from "node:crypto";
import type { Prisma, PoolCategory, PoolStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeArabicLocation, normalizeArabicToken } from "@/lib/location";
import type {
  DuplicateConflictType,
  DuplicatePoolCheckResultContract,
  PoolDetailContract,
  PoolSummaryCardContract,
} from "@/types/contracts";
import {
  ApiRouteError,
  isPrismaCode,
} from "./http";
import {
  poolDetailSelect,
  poolSummarySelect,
  toPoolDetail,
  toPoolSummary,
} from "./mappers";

type DbClient = Prisma.TransactionClient;

export interface ListPoolsFilter {
  city?: string;
  neighborhood?: string;
  category?: PoolCategory;
  status: PoolStatus;
  q?: string;
}

export async function listPools(filter: ListPoolsFilter): Promise<PoolSummaryCardContract[]> {
  const where: Prisma.PoolWhereInput = {
    status: filter.status,
    supplier: { verificationStatus: "APPROVED" },
  };
  // An OPEN pool past its deadline is no longer joinable — don't advertise it.
  if (filter.status === "OPEN") where.expiresAt = { gt: new Date() };
  if (filter.category !== undefined) where.category = filter.category;

  const normCity = filter.city !== undefined ? normalizeArabicToken(filter.city) : "";
  const normHood =
    filter.neighborhood !== undefined ? normalizeArabicToken(filter.neighborhood) : "";
  if (normCity.length > 0 && normHood.length > 0) {
    where.normalizedLocationKey = `${normCity}::${normHood}`;
  } else if (normCity.length > 0) {
    where.normalizedLocationKey = { startsWith: `${normCity}::` };
  } else if (normHood.length > 0) {
    where.normalizedLocationKey = { endsWith: `::${normHood}` };
  }

  if (filter.q !== undefined && filter.q.length > 0) {
    where.OR = [
      { title: { contains: filter.q, mode: "insensitive" } },
      { description: { contains: filter.q, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.pool.findMany({
    where,
    select: poolSummarySelect,
    orderBy:
      filter.status === "OPEN" ? { expiresAt: "asc" } : { createdAt: "desc" },
    take: 60,
  });
  return rows.map(toPoolSummary);
}

export async function getPoolDetailBySlug(
  slug: string,
  client: DbClient | typeof prisma = prisma
): Promise<PoolDetailContract | null> {
  const row = await client.pool.findUnique({ where: { slug }, select: poolDetailSelect });
  return row === null ? null : toPoolDetail(row);
}

export interface ActivePoolMatch {
  conflictType: DuplicateConflictType;
  pool: PoolSummaryCardContract;
}

/**
 * Finds an OPEN, non-expired pool with spare capacity in the exact same normalized
 * neighborhood for the same service (priority) or the same category.
 */
export async function findActiveNeighborhoodPool(
  client: DbClient | typeof prisma,
  params: { serviceId: string; category: PoolCategory; normalizedLocationKey: string }
): Promise<ActivePoolMatch | null> {
  const candidates = await client.pool.findMany({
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
  const available = candidates.filter((p) => p.claimedUnits < p.maxUnits);
  const sameService = available.find((p) => p.serviceId === params.serviceId);
  if (sameService !== undefined) {
    return { conflictType: "SAME_SERVICE", pool: toPoolSummary(sameService) };
  }
  const sameCategory = available.find((p) => p.category === params.category);
  if (sameCategory !== undefined) {
    return { conflictType: "SAME_CATEGORY", pool: toPoolSummary(sameCategory) };
  }
  return null;
}

const serviceSelect = {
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

export async function loadAvailableService(serviceId: string, client: DbClient | typeof prisma = prisma) {
  return client.supplierService.findFirst({
    where: {
      id: serviceId,
      isActive: true,
      supplier: { verificationStatus: "APPROVED" },
    },
    select: serviceSelect,
  });
}

export function serviceNotAvailableError(): ApiRouteError {
  return new ApiRouteError(
    404,
    "SERVICE_NOT_AVAILABLE",
    "هذه الخدمة غير متاحة حالياً أو مورّدها غير معتمد"
  );
}

export function duplicateMessage(type: DuplicateConflictType, pool: PoolSummaryCardContract): string {
  // Stored names may already carry "حي" (e.g. "حي الشهباء") — avoid "حي حي الشهباء".
  const place = /^حي\s/u.test(pool.neighborhood.trim()) ? pool.neighborhood.trim() : `حي ${pool.neighborhood.trim()}`;
  return type === "SAME_SERVICE"
    ? `توجد جمعية مفتوحة لنفس الخدمة في ${place} (${pool.title}) وما زال فيها متّسع، انضم إليها بدل فتح جمعية جديدة`
    : `توجد جمعية مفتوحة من نفس الفئة في ${place} (${pool.title}) وما زال فيها متّسع، يمكنك الانضمام إليها أو تأكيد فتح جمعية لخدمة مختلفة`;
}

export async function checkDuplicatePool(params: {
  serviceId: string;
  city: string;
  neighborhood: string;
}): Promise<DuplicatePoolCheckResultContract> {
  const service = await loadAvailableService(params.serviceId);
  if (service === null) throw serviceNotAvailableError();
  const { normalizedLocationKey } = normalizeArabicLocation(params.city, params.neighborhood);
  const match = await findActiveNeighborhoodPool(prisma, {
    serviceId: service.id,
    category: service.category,
    normalizedLocationKey,
  });
  if (match === null) {
    return {
      hasConflict: false,
      conflictType: null,
      normalizedLocationKey,
      message: null,
      existingPool: null,
    };
  }
  return {
    hasConflict: true,
    conflictType: match.conflictType,
    normalizedLocationKey,
    message: duplicateMessage(match.conflictType, match.pool),
    existingPool: match.pool,
  };
}

const BASE36 = "0123456789abcdefghijklmnopqrstuvwxyz";

function randomSuffix(): string {
  let out = "";
  for (let i = 0; i < 6; i += 1) out += BASE36.charAt(randomInt(BASE36.length));
  return out;
}

function buildSlug(category: PoolCategory): string {
  const base = category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `${base}-${randomSuffix()}`;
}

export interface CreatePoolInput {
  serviceId: string;
  city: string;
  neighborhood: string;
  pickupPoint: string;
  expiresInHours: number;
  confirmDistinctService: boolean;
  creatorId?: string;
}

export async function createPoolFromService(input: CreatePoolInput): Promise<PoolDetailContract> {
  const { normalizedLocationKey } = normalizeArabicLocation(input.city, input.neighborhood);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const service = await loadAvailableService(input.serviceId, tx);
          if (service === null) throw serviceNotAvailableError();

          const match = await findActiveNeighborhoodPool(tx, {
            serviceId: service.id,
            category: service.category,
            normalizedLocationKey,
          });
          if (match !== null) {
            if (match.conflictType === "SAME_SERVICE") {
              throw new ApiRouteError(
                409,
                "ACTIVE_POOL_IN_NEIGHBORHOOD",
                duplicateMessage("SAME_SERVICE", match.pool),
                { existingPool: match.pool }
              );
            }
            if (!input.confirmDistinctService) {
              throw new ApiRouteError(
                409,
                "SAME_CATEGORY_POOL_IN_NEIGHBORHOOD",
                duplicateMessage("SAME_CATEGORY", match.pool),
                { existingPool: match.pool }
              );
            }
          }

          const created = await tx.pool.create({
            data: {
              slug: buildSlug(service.category),
              serviceId: service.id,
              supplierId: service.supplierId,
              creatorId: input.creatorId ?? null,
              title: service.title,
              description: service.description,
              category: service.category,
              unitLabel: service.unitLabel,
              imageUrl: service.imageUrl,
              basePriceCents: service.basePriceCents,
              maxUnits: service.maxUnits,
              city: input.city,
              neighborhood: input.neighborhood,
              normalizedLocationKey,
              pickupPoint: input.pickupPoint,
              expiresAt: new Date(Date.now() + input.expiresInHours * 3_600_000),
              tiers: {
                create: service.tiers.map((t) => ({
                  minUnits: t.minUnits,
                  priceCents: t.priceCents,
                })),
              },
              statusLogs: {
                create: {
                  fromStatus: null,
                  toStatus: "OPEN",
                  note: "افتُتحت الجمعية من قِبل جار في الحي",
                  actorRole: "NEIGHBOR",
                },
              },
            },
            select: poolDetailSelect,
          });
          return toPoolDetail(created);
        },
        { isolationLevel: "Serializable" }
      );
    } catch (err: unknown) {
      if (isPrismaCode(err, "P2002") && attempt < 2) continue;
      throw err;
    }
  }
  throw new ApiRouteError(409, "CONCURRENT_UPDATE", "تعذر إنشاء الجمعية، يرجى إعادة المحاولة", {
    details: { retryable: true },
  });
}
