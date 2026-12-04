import "server-only";
import { randomInt } from "node:crypto";
import type { PoolCategory, PoolStatus, Prisma } from "@prisma/client";
import { ApiError, isPrismaCode } from "@/lib/http";
import { normalizeArabicLocation, normalizeArabicToken } from "@/lib/location";
import type {
  DuplicateConflictType,
  DuplicatePoolCheckResultContract,
  PoolDetailContract,
  PoolSummaryCardContract,
} from "@/types/contracts";
import { toPoolDetail, toPoolSummary } from "./mappers";
import { poolStatusWhere } from "@/lib/pool-status";
import {
  createPoolRecord,
  expireOpenPoolsPastDeadline,
  findActivePoolCandidates,
  findApprovedActiveService,
  findPoolBySlug,
  findPools,
  withSerializableTransaction,
  type PoolDbClient,
} from "./repository";

export interface ListPoolsFilter {
  city?: string;
  neighborhood?: string;
  category?: PoolCategory;
  status: PoolStatus;
  q?: string;
}

/**
 * Lazily closes unfilled pools whose deadline has passed (OPEN -> EXPIRED + SYSTEM status log).
 * Only for mutating paths (POST/PATCH). Reads use `effectivePoolStatus` and never write.
 */
export async function expireStalePools(): Promise<number> {
  return expireOpenPoolsPastDeadline("انتهت مهلة الجمعية قبل اكتمال العدد فأُغلقت تلقائياً");
}

export async function listPools(filter: ListPoolsFilter): Promise<PoolSummaryCardContract[]> {
  const where: Prisma.PoolWhereInput = {
    supplier: { verificationStatus: "APPROVED" },
  };
  // Filter on the effective (read-time) status: an OPEN pool past its deadline counts as EXPIRED.
  if (filter.status !== undefined) where.AND = [poolStatusWhere(filter.status)];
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

  const rows = await findPools(
    where,
    filter.status === "OPEN" ? { expiresAt: "asc" } : { createdAt: "desc" }
  );
  return rows.map(toPoolSummary);
}

export async function getPoolDetailBySlug(
  slug: string,
  client?: PoolDbClient
): Promise<PoolDetailContract | null> {
  const row = await findPoolBySlug(slug, client);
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
  params: { serviceId: string; category: PoolCategory; normalizedLocationKey: string },
  client?: PoolDbClient
): Promise<ActivePoolMatch | null> {
  const candidates = await findActivePoolCandidates(params, client);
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

export function serviceNotAvailableError(): ApiError {
  return new ApiError(
    404,
    "SERVICE_NOT_AVAILABLE",
    "هذه الخدمة غير متاحة حالياً أو مورّدها غير معتمد"
  );
}

export function duplicateMessage(type: DuplicateConflictType, pool: PoolSummaryCardContract): string {
  // Stored names may already carry "حي" (e.g. "حي الشهباء") — avoid "حي حي الشهباء".
  const place = /^حي\s/u.test(pool.neighborhood.trim())
    ? pool.neighborhood.trim()
    : `حي ${pool.neighborhood.trim()}`;
  return type === "SAME_SERVICE"
    ? `توجد جمعية مفتوحة لنفس الخدمة في ${place} (${pool.title}) وما زال فيها متّسع، انضم إليها بدل فتح جمعية جديدة`
    : `توجد جمعية مفتوحة من نفس الفئة في ${place} (${pool.title}) وما زال فيها متّسع، يمكنك الانضمام إليها أو تأكيد فتح جمعية لخدمة مختلفة`;
}

export async function checkDuplicatePool(params: {
  serviceId: string;
  city: string;
  neighborhood: string;
}): Promise<DuplicatePoolCheckResultContract> {
  const service = await findApprovedActiveService(params.serviceId);
  if (service === null) throw serviceNotAvailableError();
  const { normalizedLocationKey } = normalizeArabicLocation(params.city, params.neighborhood);
  const match = await findActiveNeighborhoodPool({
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

export interface CreatePoolServiceInput {
  serviceId: string;
  city: string;
  neighborhood: string;
  pickupPoint: string;
  expiresInHours: number;
  confirmDistinctService: boolean;
  creatorId?: string;
}

export async function createPoolFromService(
  input: CreatePoolServiceInput
): Promise<PoolDetailContract> {
  const { normalizedLocationKey } = normalizeArabicLocation(input.city, input.neighborhood);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await withSerializableTransaction(async (tx) => {
        const service = await findApprovedActiveService(input.serviceId, tx);
        if (service === null) throw serviceNotAvailableError();

        const match = await findActiveNeighborhoodPool(
          {
            serviceId: service.id,
            category: service.category,
            normalizedLocationKey,
          },
          tx
        );
        if (match !== null) {
          if (match.conflictType === "SAME_SERVICE") {
            throw new ApiError(
              409,
              "ACTIVE_POOL_IN_NEIGHBORHOOD",
              duplicateMessage("SAME_SERVICE", match.pool),
              { existingPool: match.pool }
            );
          }
          if (!input.confirmDistinctService) {
            throw new ApiError(
              409,
              "SAME_CATEGORY_POOL_IN_NEIGHBORHOOD",
              duplicateMessage("SAME_CATEGORY", match.pool),
              { existingPool: match.pool }
            );
          }
        }

        const created = await createPoolRecord(tx, {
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
        });
        return toPoolDetail(created);
      });
    } catch (err: unknown) {
      if (isPrismaCode(err, "P2002") && attempt < 2) continue;
      throw err;
    }
  }
  throw new ApiError(409, "CONCURRENT_UPDATE", "تعذر إنشاء الجمعية، يرجى إعادة المحاولة", {
    details: { retryable: true },
  });
}
