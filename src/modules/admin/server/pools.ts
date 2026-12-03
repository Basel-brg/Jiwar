import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { calculatePoolPricing } from "@/lib/pricing";
import { buildNormalizedLocationKey } from "@/lib/location";
import { HttpError } from "@/modules/admin/server/http";
import type { z } from "zod";
import { validateTiers, type TierInput, type createPoolBodySchema } from "@/modules/admin/schemas";
import type {
  ParticipationView,
  PoolCategoryValue,
  PoolDetail,
  PoolListItem,
  PoolStatusValue,
  ServiceOption,
} from "@/modules/admin/types";

const tierSelect = { id: true, minUnits: true, priceCents: true } as const;

export async function listPools(filters: {
  q?: string;
  status?: PoolStatusValue;
  city?: string;
}): Promise<PoolListItem[]> {
  const rows = await prisma.pool.findMany({
    where: {
      status: filters.status,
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
      tiers: { select: tierSelect },
    },
  });
  return rows.map(
    (r): PoolListItem => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      category: r.category,
      city: r.city,
      neighborhood: r.neighborhood,
      supplierName: r.supplier.companyName,
      status: r.status,
      basePriceCents: r.basePriceCents,
      activePriceCents: calculatePoolPricing(r.basePriceCents, r.tiers, r.claimedUnits)
        .activePriceCents,
      maxUnits: r.maxUnits,
      claimedUnits: r.claimedUnits,
      expiresAt: r.expiresAt.toISOString(),
    })
  );
}

export function toParticipationView(p: {
  id: string;
  neighborName: string;
  phone: string;
  units: number;
  pickupCode: string;
  isPickedUp: boolean;
  pickedUpAt: Date | null;
  createdAt: Date;
}): ParticipationView {
  return {
    id: p.id,
    neighborName: p.neighborName,
    phone: p.phone,
    units: p.units,
    pickupCode: p.pickupCode,
    isPickedUp: p.isPickedUp,
    pickedUpAt: p.pickedUpAt === null ? null : p.pickedUpAt.toISOString(),
    createdAt: p.createdAt.toISOString(),
  };
}

export async function getPoolDetail(id: string): Promise<PoolDetail | null> {
  const r = await prisma.pool.findUnique({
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
      tiers: { orderBy: { minUnits: "asc" }, select: tierSelect },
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
  if (r === null) return null;
  return {
    id: r.id,
    slug: r.slug,
    serviceId: r.serviceId,
    title: r.title,
    description: r.description,
    category: r.category,
    unitLabel: r.unitLabel,
    imageUrl: r.imageUrl,
    city: r.city,
    neighborhood: r.neighborhood,
    pickupPoint: r.pickupPoint,
    pickupWindow: r.pickupWindow,
    basePriceCents: r.basePriceCents,
    maxUnits: r.maxUnits,
    claimedUnits: r.claimedUnits,
    status: r.status,
    expiresAt: r.expiresAt.toISOString(),
    supplierName: r.supplier.companyName,
    tiers: r.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents })),
    statusLogs: r.statusLogs.map((l) => ({
      id: l.id,
      fromStatus: l.fromStatus,
      toStatus: l.toStatus,
      note: l.note,
      createdAt: l.createdAt.toISOString(),
    })),
    participations: r.participations.map(toParticipationView),
  };
}

export async function listActiveServices(): Promise<ServiceOption[]> {
  const rows = await prisma.supplierService.findMany({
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
      tiers: { orderBy: { minUnits: "asc" }, select: tierSelect },
    },
  });
  return rows.map(
    (r): ServiceOption => ({
      id: r.id,
      supplierName: r.supplier.companyName,
      title: r.title,
      description: r.description,
      category: r.category,
      unitLabel: r.unitLabel,
      imageUrl: r.imageUrl,
      basePriceCents: r.basePriceCents,
      maxUnits: r.maxUnits,
      tiers: r.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents })),
    })
  );
}

function generateSlug(category: PoolCategoryValue): string {
  return `${category.toLowerCase()}-${randomBytes(4).toString("hex").slice(0, 6)}`;
}

export type CreatePoolInput = z.infer<typeof createPoolBodySchema>;

export async function createPool(input: CreatePoolInput): Promise<{ id: string; slug: string }> {
  return prisma.$transaction(async (tx) => {
    const service = await tx.supplierService.findFirst({
      where: { id: input.serviceId, isActive: true, supplier: { verificationStatus: "APPROVED" } },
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
        tiers: { orderBy: { minUnits: "asc" }, select: tierSelect },
      },
    });
    if (service === null) throw new HttpError(404, "SERVICE_NOT_FOUND");

    const basePriceCents = input.basePriceCents ?? service.basePriceCents;
    const maxUnits = input.maxUnits ?? service.maxUnits;
    const tiers: TierInput[] =
      input.tiers ?? service.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents }));
    if (validateTiers(tiers, basePriceCents, maxUnits) !== null) {
      throw new HttpError(422, "INVALID_TIERS");
    }
    const category = input.category ?? service.category;

    const pool = await tx.pool.create({
      data: {
        slug: generateSlug(category),
        serviceId: service.id,
        supplierId: service.supplierId,
        title: input.title ?? service.title,
        description: input.description ?? service.description,
        category,
        unitLabel: input.unitLabel ?? service.unitLabel,
        imageUrl: input.imageUrl ?? service.imageUrl,
        city: input.city,
        neighborhood: input.neighborhood,
        normalizedLocationKey: buildNormalizedLocationKey(input.city, input.neighborhood),
        pickupPoint: input.pickupPoint,
        pickupWindow: input.pickupWindow === undefined || input.pickupWindow.length === 0 ? null : input.pickupWindow,
        basePriceCents,
        maxUnits,
        expiresAt: input.expiresAt,
        status: "OPEN",
        tiers: { create: tiers },
        statusLogs: { create: { fromStatus: null, toStatus: "OPEN", note: "أُنشئت الجمعية من قِبل الإدارة", actorRole: "ADMIN" } },
      },
      select: { id: true, slug: true },
    });
    return pool;
  });
}

export interface UpdatePoolInput {
  title?: string;
  description?: string;
  category?: PoolCategoryValue;
  unitLabel?: string;
  imageUrl?: string;
  city?: string;
  neighborhood?: string;
  pickupPoint?: string;
  pickupWindow?: string | null;
  basePriceCents?: number;
  maxUnits?: number;
  expiresAt?: Date;
}

export async function updatePool(id: string, input: UpdatePoolInput): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const current = await tx.pool.findUnique({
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
    if (current === null) throw new HttpError(404, "NOT_FOUND");

    if (input.maxUnits !== undefined && input.maxUnits < current.claimedUnits) {
      throw new HttpError(409, "MAX_BELOW_CLAIMED");
    }
    const nextBase = input.basePriceCents ?? current.basePriceCents;
    const nextMax = input.maxUnits ?? current.maxUnits;
    if (input.basePriceCents !== undefined || input.maxUnits !== undefined) {
      const sorted = [...current.tiers].sort((a, b) => a.minUnits - b.minUnits);
      if (validateTiers(sorted, nextBase, nextMax) !== null) {
        throw new HttpError(422, "TIERS_CONFLICT");
      }
    }

    const city = input.city ?? current.city;
    const neighborhood = input.neighborhood ?? current.neighborhood;
    const locationChanged = input.city !== undefined || input.neighborhood !== undefined;

    // Conditional write: a join that lands between the read and this write cannot push
    // claimedUnits above the new maxUnits (guard evaluated atomically by the UPDATE).
    const res = await tx.pool.updateMany({
      where: { id, claimedUnits: { lte: nextMax } },
      data: {
        title: input.title,
        description: input.description,
        category: input.category,
        unitLabel: input.unitLabel,
        imageUrl: input.imageUrl,
        city: input.city,
        neighborhood: input.neighborhood,
        normalizedLocationKey: locationChanged
          ? buildNormalizedLocationKey(city, neighborhood)
          : undefined,
        pickupPoint: input.pickupPoint,
        pickupWindow: input.pickupWindow,
        basePriceCents: input.basePriceCents,
        maxUnits: input.maxUnits,
        expiresAt: input.expiresAt,
      },
    });
    if (res.count === 0) throw new HttpError(409, "MAX_BELOW_CLAIMED");
  });
}

export async function replaceTiers(id: string, tiers: TierInput[]): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const pool = await tx.pool.findUnique({
      where: { id },
      select: { basePriceCents: true, maxUnits: true },
    });
    if (pool === null) throw new HttpError(404, "NOT_FOUND");
    if (validateTiers(tiers, pool.basePriceCents, pool.maxUnits) !== null) {
      throw new HttpError(422, "INVALID_TIERS");
    }
    await tx.priceTier.deleteMany({ where: { poolId: id } });
    if (tiers.length > 0) {
      await tx.priceTier.createMany({
        data: tiers.map((t) => ({ poolId: id, minUnits: t.minUnits, priceCents: t.priceCents })),
      });
    }
  });
}

export async function deletePool(id: string): Promise<void> {
  const existing = await prisma.pool.findUnique({ where: { id }, select: { id: true } });
  if (existing === null) throw new HttpError(404, "NOT_FOUND");
  await prisma.pool.delete({ where: { id }, select: { id: true } });
}

export async function changePoolStatus(
  id: string,
  toStatus: PoolStatusValue,
  note: string
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const pool = await tx.pool.findUnique({ where: { id }, select: { status: true } });
    if (pool === null) throw new HttpError(404, "NOT_FOUND");
    if (pool.status === toStatus) throw new HttpError(409, "SAME_STATUS");
    await tx.pool.update({ where: { id }, data: { status: toStatus }, select: { id: true } });
    await tx.poolStatusLog.create({
      data: { poolId: id, fromStatus: pool.status, toStatus, note, actorRole: "ADMIN" },
      select: { id: true },
    });
  });
}

export async function listParticipants(poolId: string): Promise<ParticipationView[] | null> {
  const pool = await prisma.pool.findUnique({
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
  if (pool === null) return null;
  return pool.participations.map(toParticipationView);
}
