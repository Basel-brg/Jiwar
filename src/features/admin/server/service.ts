import "server-only";
import { randomBytes } from "node:crypto";
import type { z } from "zod";
import { expireStalePools } from "@/features/pools/server/service";
import { ApiError } from "@/lib/http";
import { buildNormalizedLocationKey } from "@/lib/location";
import { calculatePoolPricing } from "@/lib/pricing";
import { effectivePoolStatus } from "@/lib/pool-status";
import { evaluatePoolTransition } from "../pool-status-transitions";
import { validateTiers, type TierInput, type createPoolBodySchema } from "../schemas";
import type {
  OverviewData,
  ParticipationView,
  PickupLookupResult,
  PoolCategoryValue,
  PoolDetail,
  PoolListItem,
  PoolStatusValue,
  ServiceOption,
  SupplierDetail,
  SupplierListItem,
  SupplierStatusValue,
} from "../types";
import {
  countPendingSuppliers,
  createAdminPoolInTx,
  deleteParticipationAndReopenIfNeededInTx,
  deletePoolById,
  fetchOverviewMetrics,
  findActiveApprovedServices,
  findAdminPoolDetail,
  findAdminPoolParticipants,
  findAdminPools,
  findAdminSupplierDetail,
  findAdminSuppliers,
  findApprovedServiceInTx,
  findParticipationByPickupCode,
  findParticipationForCancelInTx,
  findParticipationPickupStateInTx,
  findPoolForUpdateInTx,
  findPoolIdById,
  findPoolStatusInTx,
  findPoolTierBoundsInTx,
  findSupplierStatusInTx,
  markParticipationPickedUpAdminInTx,
  replacePoolTiersInTx,
  runAdminTransaction,
  setPoolStatusWithLogInTx,
  updatePoolIfCapacityValidInTx,
  updateSupplierVerificationInTx,
} from "./repository";

// ---------- Overview ----------

export async function getOverview(): Promise<OverviewData> {
  const [pools, approvedSuppliers, pendingSuppliers, participantAgg, eligible, pickedUp] =
    await fetchOverviewMetrics();

  const poolsByStatus: Record<PoolStatusValue, number> = {
    OPEN: 0,
    LOCKED: 0,
    SHIPPING: 0,
    DELIVERED: 0,
    EXPIRED: 0,
  };
  let totalSavedCents = 0;
  for (const pool of pools) {
    poolsByStatus[effectivePoolStatus(pool.status, pool.expiresAt)] += 1;
    totalSavedCents += calculatePoolPricing(pool.basePriceCents, pool.tiers, pool.claimedUnits)
      .totalNeighborhoodSavedCents;
  }

  return {
    totalSavedCents,
    poolsByStatus,
    totalPools: pools.length,
    approvedSuppliers,
    pendingSuppliers,
    pickupRatePercent: eligible > 0 ? Math.round((pickedUp / eligible) * 100) : null,
    pickedUpCount: pickedUp,
    eligibleParticipations: eligible,
    totalParticipants: participantAgg._count._all,
    totalUnits: participantAgg._sum.units ?? 0,
  };
}

export async function getPendingSuppliersCount(): Promise<number> {
  return countPendingSuppliers();
}

// ---------- Suppliers ----------

export async function listSuppliers(
  status: SupplierStatusValue | "ALL" | undefined
): Promise<SupplierListItem[]> {
  const rows = await findAdminSuppliers(status);
  const items = rows.map(
    (r): SupplierListItem => ({
      id: r.id,
      companyName: r.companyName,
      contactName: r.contactName,
      phone: r.phone,
      email: r.user.email,
      citiesCovered: r.citiesCovered,
      verificationStatus: r.verificationStatus,
      rejectionReason: r.rejectionReason,
      createdAt: r.createdAt.toISOString(),
      documentsCount: r._count.documents,
    })
  );
  // PENDING first, then newest.
  return [...items].sort((a, b) => {
    const pa = a.verificationStatus === "PENDING" ? 0 : 1;
    const pb = b.verificationStatus === "PENDING" ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function getSupplierDetail(id: string): Promise<SupplierDetail> {
  const r = await findAdminSupplierDetail(id);
  if (r === null) {
    throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود أو حُذف");
  }
  return {
    id: r.id,
    companyName: r.companyName,
    contactName: r.contactName,
    phone: r.phone,
    email: r.user.email,
    bio: r.bio,
    citiesCovered: r.citiesCovered,
    verificationStatus: r.verificationStatus,
    rejectionReason: r.rejectionReason,
    verifiedAt: r.verifiedAt === null ? null : r.verifiedAt.toISOString(),
    createdAt: r.createdAt.toISOString(),
    documentsCount: r.documents.length,
    documents: r.documents.map((d) => ({
      id: d.id,
      docType: d.docType,
      title: d.title,
      mimeType: d.mimeType,
      fileSizeBytes: d.fileSizeBytes,
      uploadedAt: d.uploadedAt.toISOString(),
      fileDataUrl: d.fileUrl,
    })),
  };
}

type VerificationAction = "APPROVE" | "REJECT" | "SUSPEND" | "REINSTATE";

const TRANSITIONS: Record<
  VerificationAction,
  { from: readonly SupplierStatusValue[]; to: SupplierStatusValue }
> = {
  APPROVE: { from: ["PENDING", "REJECTED"], to: "APPROVED" },
  REJECT: { from: ["PENDING", "APPROVED"], to: "REJECTED" },
  SUSPEND: { from: ["APPROVED"], to: "SUSPENDED" },
  REINSTATE: { from: ["SUSPENDED"], to: "APPROVED" },
};

export async function applyVerification(
  id: string,
  action: VerificationAction,
  reason: string | undefined
): Promise<SupplierStatusValue> {
  const rule = TRANSITIONS[action];
  return runAdminTransaction(async (tx) => {
    const current = await findSupplierStatusInTx(tx, id);
    if (current === null) {
      throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود أو حُذف");
    }
    if (!rule.from.includes(current.verificationStatus)) {
      throw new ApiError(
        409,
        "INVALID_TRANSITION",
        "هذا الإجراء غير متاح لحالة المورّد الحالية"
      );
    }
    const approving = rule.to === "APPROVED";
    await updateSupplierVerificationInTx(tx, id, {
      verificationStatus: rule.to,
      verifiedAt: approving ? new Date() : undefined,
      rejectionReason: approving
        ? null
        : reason === undefined || reason.length === 0
          ? null
          : reason,
    });
    return rule.to;
  });
}

// ---------- Pools ----------

export async function listPools(filters: {
  q?: string;
  status?: PoolStatusValue;
  city?: string;
}): Promise<PoolListItem[]> {
  const rows = await findAdminPools(filters);
  return rows.map(
    (r): PoolListItem => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      category: r.category,
      city: r.city,
      neighborhood: r.neighborhood,
      supplierName: r.supplier.companyName,
      status: effectivePoolStatus(r.status, r.expiresAt),
      basePriceCents: r.basePriceCents,
      activePriceCents: calculatePoolPricing(r.basePriceCents, r.tiers, r.claimedUnits)
        .activePriceCents,
      maxUnits: r.maxUnits,
      claimedUnits: r.claimedUnits,
      expiresAt: r.expiresAt.toISOString(),
    })
  );
}

function toParticipationView(p: {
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

export async function getPoolDetail(id: string): Promise<PoolDetail> {
  const r = await findAdminPoolDetail(id);
  if (r === null) {
    throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود أو حُذف");
  }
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
    status: effectivePoolStatus(r.status, r.expiresAt),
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
  const rows = await findActiveApprovedServices();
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
  return runAdminTransaction(async (tx) => {
    const service = await findApprovedServiceInTx(tx, input.serviceId);
    if (service === null) {
      throw new ApiError(
        404,
        "SERVICE_NOT_FOUND",
        "الخدمة غير متاحة أو مورّدها غير موثّق"
      );
    }

    const basePriceCents = input.basePriceCents ?? service.basePriceCents;
    const maxUnits = input.maxUnits ?? service.maxUnits;
    const tiers: TierInput[] =
      input.tiers ?? service.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents }));
    if (validateTiers(tiers, basePriceCents, maxUnits) !== null) {
      throw new ApiError(
        422,
        "INVALID_TIERS",
        "الشرائح غير صالحة: الأسعار يجب أن تنخفض والكميات أن تزيد"
      );
    }
    const category = input.category ?? service.category;

    return createAdminPoolInTx(tx, {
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
      pickupWindow:
        input.pickupWindow === undefined || input.pickupWindow.length === 0
          ? null
          : input.pickupWindow,
      basePriceCents,
      maxUnits,
      expiresAt: input.expiresAt,
      status: "OPEN",
      tiers: { create: tiers },
      statusLogs: {
        create: {
          fromStatus: null,
          toStatus: "OPEN",
          note: "أُنشئت الجمعية من قِبل الإدارة",
          actorRole: "ADMIN",
        },
      },
    });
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

function pricingLockedError(): ApiError {
  return new ApiError(
    409,
    "PRICING_LOCKED",
    "لا يمكن تعديل السعر الأساسي أو الشرائح بعد انضمام جيران إلى الجمعية"
  );
}

export async function updatePool(id: string, input: UpdatePoolInput): Promise<PoolDetail> {
  await runAdminTransaction(async (tx) => {
    const current = await findPoolForUpdateInTx(tx, id);
    if (current === null) {
      throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود أو حُذف");
    }

    if (input.maxUnits !== undefined && input.maxUnits < current.claimedUnits) {
      throw new ApiError(
        409,
        "MAX_BELOW_CLAIMED",
        "الحد الأقصى أقل من الوحدات المحجوزة فعلياً"
      );
    }
    if (
      current.claimedUnits > 0 &&
      input.basePriceCents !== undefined &&
      input.basePriceCents !== current.basePriceCents
    ) {
      throw pricingLockedError();
    }
    const nextBase = input.basePriceCents ?? current.basePriceCents;
    const nextMax = input.maxUnits ?? current.maxUnits;
    if (input.basePriceCents !== undefined || input.maxUnits !== undefined) {
      const sorted = [...current.tiers].sort((a, b) => a.minUnits - b.minUnits);
      if (validateTiers(sorted, nextBase, nextMax) !== null) {
        throw new ApiError(
          422,
          "TIERS_CONFLICT",
          "السعر أو الحد الأقصى الجديد يتعارض مع الشرائح الحالية، عدّل الشرائح أولاً"
        );
      }
    }

    const city = input.city ?? current.city;
    const neighborhood = input.neighborhood ?? current.neighborhood;
    const locationChanged = input.city !== undefined || input.neighborhood !== undefined;

    const count = await updatePoolIfCapacityValidInTx(tx, id, nextMax, {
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
    });
    if (count === 0) {
      throw new ApiError(
        409,
        "MAX_BELOW_CLAIMED",
        "الحد الأقصى أقل من الوحدات المحجوزة فعلياً"
      );
    }
  });
  return getPoolDetail(id);
}

function sameTiers(a: readonly TierInput[], b: readonly TierInput[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort((x, y) => x.minUnits - y.minUnits);
  const sortedB = [...b].sort((x, y) => x.minUnits - y.minUnits);
  return sortedA.every((tier, i) => {
    const other = sortedB[i];
    return other !== undefined && tier.minUnits === other.minUnits && tier.priceCents === other.priceCents;
  });
}

export async function replaceTiers(id: string, tiers: TierInput[]): Promise<void> {
  await runAdminTransaction(async (tx) => {
    const pool = await findPoolTierBoundsInTx(tx, id);
    if (pool === null) {
      throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود أو حُذف");
    }
    if (pool.claimedUnits > 0 && !sameTiers(pool.tiers, tiers)) {
      throw pricingLockedError();
    }
    if (validateTiers(tiers, pool.basePriceCents, pool.maxUnits) !== null) {
      throw new ApiError(
        422,
        "INVALID_TIERS",
        "الشرائح غير صالحة: الأسعار يجب أن تنخفض والكميات أن تزيد"
      );
    }
    await replacePoolTiersInTx(tx, id, tiers);
  });
}

export async function deletePool(id: string): Promise<void> {
  const existing = await findPoolIdById(id);
  if (existing === null) {
    throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود أو حُذف");
  }
  if (existing._count.participations > 0) {
    throw new ApiError(
      409,
      "POOL_HAS_PARTICIPANTS",
      "لا يمكن حذف جمعية فيها مشاركات جيران. ألغِ المشاركات أولاً أو غيّر حالتها إلى منتهية."
    );
  }
  await deletePoolById(id);
}

export async function changePoolStatus(
  id: string,
  toStatus: PoolStatusValue,
  note: string
): Promise<void> {
  // Persist any read-time expiry first so the transition graph sees the real stored status.
  await expireStalePools();
  await runAdminTransaction(async (tx) => {
    const pool = await findPoolStatusInTx(tx, id);
    if (pool === null) {
      throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود أو حُذف");
    }
    const verdict = evaluatePoolTransition(pool, toStatus);
    if (!verdict.ok) {
      throw new ApiError(409, verdict.code, verdict.message);
    }
    const moved = await setPoolStatusWithLogInTx(tx, id, pool.status, toStatus, note);
    if (!moved) {
      throw new ApiError(
        409,
        "INVALID_TRANSITION",
        "تغيّرت حالة الجمعية للتو، حدّث الصفحة وأعد المحاولة"
      );
    }
  });
}

export async function listParticipants(poolId: string): Promise<ParticipationView[]> {
  const pool = await findAdminPoolParticipants(poolId);
  if (pool === null) {
    throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود أو حُذف");
  }
  return pool.participations.map(toParticipationView);
}

// ---------- Pickups ----------

export async function lookupPickup(code: string): Promise<PickupLookupResult> {
  const p = await findParticipationByPickupCode(code);
  if (p === null) {
    throw new ApiError(404, "CODE_NOT_FOUND", "لا توجد مشاركة بهذا الكود");
  }
  return { participation: toParticipationView(p), pool: p.pool };
}

export async function confirmPickup(code: string): Promise<PickupLookupResult> {
  await runAdminTransaction(async (tx) => {
    const p = await findParticipationPickupStateInTx(tx, code);
    if (p === null) {
      throw new ApiError(404, "CODE_NOT_FOUND", "لا توجد مشاركة بهذا الكود");
    }
    if (p.isPickedUp) {
      throw new ApiError(409, "ALREADY_PICKED_UP", "تم استلام هذه الحصة مسبقاً");
    }
    const count = await markParticipationPickedUpAdminInTx(tx, p.id);
    if (count === 0) {
      throw new ApiError(409, "ALREADY_PICKED_UP", "تم استلام هذه الحصة مسبقاً");
    }
  });
  return lookupPickup(code);
}

export async function cancelParticipation(id: string): Promise<void> {
  await runAdminTransaction(async (tx) => {
    const p = await findParticipationForCancelInTx(tx, id);
    if (p === null) {
      throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود أو حُذف");
    }
    if (p.isPickedUp) {
      throw new ApiError(409, "ALREADY_PICKED_UP", "تم استلام هذه الحصة مسبقاً");
    }
    await deleteParticipationAndReopenIfNeededInTx(tx, {
      id: p.id,
      units: p.units,
      neighborName: p.neighborName,
      poolId: p.pool.id,
    });
  });
}
