import "server-only";
import { effectivePoolStatus } from "@/lib/pool-status";
import { hashPassword } from "@/features/auth/server/session";
import { ApiError, isPrismaCode, zodFieldErrors } from "@/lib/http";
import { normalizeArabicToken } from "@/lib/location";
import { maskPhone } from "@/lib/pickup-code";
import { calculatePoolPricing } from "@/lib/pricing";
import type {
  PoolCategory,
  PublicSupplierContract,
  PublicSupplierServiceContract,
  SupplierVerificationStatus,
} from "@/types/contracts";
import {
  base64DecodedBytes,
  parseDataUrl,
  serviceFullSchema,
  type LegalDocumentInput,
  type ParticipantView,
  type PoolView,
  type RegisterSupplierInput,
  type ServiceView,
} from "../schemas";
import {
  advanceSupplierPoolStatusTransaction,
  createSupplierAccountTransaction,
  createSupplierServiceRecord,
  findAccountUserByEmail,
  findApprovedSuppliersWithServices,
  findParticipationForSupplierPickup,
  findSupplierPoolParticipants,
  findSupplierPools,
  findSupplierPoolStatus,
  findSupplierProfileById,
  findSupplierServiceById,
  findSupplierServices,
  markParticipationPickedUp,
  updateSupplierServiceTransaction,
  uploadSupplierDocumentTransaction,
} from "./repository";

export interface ListSuppliersFilter {
  city?: string;
  category?: PoolCategory;
}

export async function listApprovedSuppliers(
  filter: ListSuppliersFilter
): Promise<PublicSupplierContract[]> {
  const rows = await findApprovedSuppliersWithServices(filter.category);

  const wantedCity =
    filter.city !== undefined ? normalizeArabicToken(filter.city) : "";

  const filtered =
    wantedCity.length > 0
      ? rows.filter((row) =>
          row.citiesCovered.some((c) => normalizeArabicToken(c) === wantedCity)
        )
      : rows;

  return filtered.map((row) => ({
    id: row.id,
    companyName: row.companyName,
    bio: row.bio,
    citiesCovered: row.citiesCovered,
    verifiedAt: row.verifiedAt !== null ? row.verifiedAt.toISOString() : null,
    services: row.services.map((s): PublicSupplierServiceContract => {
      const lastTier = s.tiers[s.tiers.length - 1];
      return {
        id: s.id,
        supplierId: s.supplierId,
        title: s.title,
        description: s.description,
        category: s.category,
        unitLabel: s.unitLabel,
        imageUrl: s.imageUrl,
        basePriceCents: s.basePriceCents,
        maxUnits: s.maxUnits,
        lowestTierPriceCents:
          lastTier !== undefined
            ? Math.min(s.basePriceCents, lastTier.priceCents)
            : s.basePriceCents,
        tiers: s.tiers,
      };
    }),
  }));
}

export async function registerSupplier(
  data: RegisterSupplierInput
): Promise<{ userId: string; redirectTo: string }> {
  // Server-computed sizes: never trust the client-sent fileSizeBytes.
  const documents = data.documents.map((doc) => {
    const payload = parseDataUrl(doc.fileDataUrl);
    return {
      docType: doc.docType,
      title: doc.title,
      fileUrl: doc.fileDataUrl,
      mimeType: doc.mimeType,
      fileSizeBytes: payload === null ? doc.fileSizeBytes : base64DecodedBytes(payload.base64),
    };
  });

  const existing = await findAccountUserByEmail(data.email);
  if (existing !== null) {
    throw new ApiError(
      409,
      "EMAIL_TAKEN",
      "هذا البريد الإلكتروني مسجّل مسبقاً. سجّل الدخول أو استخدم بريداً آخر.",
      { details: { email: ["هذا البريد مسجّل مسبقاً"] } }
    );
  }

  const passwordHash = await hashPassword(data.password);

  try {
    const userId = await createSupplierAccountTransaction({
      email: data.email,
      passwordHash,
      companyName: data.companyName,
      contactName: data.contactName,
      phone: data.phone,
      citiesCovered: data.citiesCovered,
      bio: data.bio,
      documents,
    });
    return { userId, redirectTo: "/supplier" };
  } catch (err: unknown) {
    if (isPrismaCode(err, "P2002")) {
      throw new ApiError(
        409,
        "EMAIL_TAKEN",
        "هذا البريد الإلكتروني مسجّل مسبقاً. سجّل الدخول أو استخدم بريداً آخر.",
        { details: { email: ["هذا البريد مسجّل مسبقاً"] } }
      );
    }
    throw err;
  }
}

export async function uploadSupplierDocument(
  supplierId: string,
  supplierStatus: SupplierVerificationStatus,
  doc: LegalDocumentInput
) {
  if (supplierStatus !== "PENDING" && supplierStatus !== "REJECTED") {
    throw new ApiError(
      409,
      "DOCUMENT_UPLOAD_NOT_ALLOWED",
      "لا يمكن رفع مستندات في حالة الحساب الحالية."
    );
  }
  const created = await uploadSupplierDocumentTransaction(supplierId, doc);
  return { ...created, uploadedAt: created.uploadedAt.toISOString() };
}

function toServiceView(row: {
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
  const rows = await findSupplierServices(supplierId);
  return rows.map(toServiceView);
}

export async function createSupplierService(
  supplierId: string,
  input: {
    title: string;
    description: string;
    category: PoolCategory;
    unitLabel: string;
    imageUrl: string;
    basePriceCents: number;
    maxUnits: number;
    isActive?: boolean;
    tiers: { minUnits: number; priceCents: number }[];
  }
): Promise<ServiceView> {
  const created = await createSupplierServiceRecord(supplierId, {
    ...input,
    isActive: input.isActive ?? true,
  });
  return toServiceView(created);
}

export async function updateSupplierService(
  id: string,
  supplierId: string,
  patch: Partial<{
    title: string;
    description: string;
    category: PoolCategory;
    unitLabel: string;
    imageUrl: string;
    basePriceCents: number;
    maxUnits: number;
    isActive: boolean;
    tiers: { minUnits: number; priceCents: number }[];
  }>
): Promise<ServiceView> {
  const existing = await findSupplierServiceById(id, supplierId);
  if (existing === null) {
    throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود.");
  }

  // Validate the merged final state so cross-field rules (tiers vs base price) always hold.
  const merged = serviceFullSchema.safeParse({
    title: patch.title ?? existing.title,
    description: patch.description ?? existing.description,
    category: patch.category ?? existing.category,
    unitLabel: patch.unitLabel ?? existing.unitLabel,
    imageUrl: patch.imageUrl ?? existing.imageUrl,
    basePriceCents: patch.basePriceCents ?? existing.basePriceCents,
    maxUnits: patch.maxUnits ?? existing.maxUnits,
    isActive: patch.isActive ?? existing.isActive,
    tiers:
      patch.tiers ?? existing.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents })),
  });
  if (!merged.success) {
    throw new ApiError(
      422,
      "VALIDATION_ERROR",
      "تحقق من الحقول المُدخلة.",
      { details: zodFieldErrors(merged.error) }
    );
  }

  const updated = await updateSupplierServiceTransaction(
    id,
    supplierId,
    merged.data,
    patch.tiers !== undefined
  );
  if (updated === null) {
    throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود.");
  }
  return toServiceView(updated);
}

export async function listSupplierPools(supplierId: string): Promise<PoolView[]> {
  const rows = await findSupplierPools(supplierId);
  return rows.map((p) => {
    const pricing = calculatePoolPricing(p.basePriceCents, p.tiers, p.claimedUnits);
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      status: effectivePoolStatus(p.status, p.expiresAt),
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

export async function listPoolParticipants(
  supplierId: string,
  poolId: string
): Promise<ParticipantView[]> {
  const pool = await findSupplierPoolParticipants(supplierId, poolId);
  if (pool === null) {
    throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود.");
  }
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

export async function advanceSupplierPoolStatus(
  id: string,
  supplierId: string,
  toStatus: "SHIPPING" | "DELIVERED",
  note?: string
): Promise<{ id: string; status: "SHIPPING" | "DELIVERED" }> {
  const pool = await findSupplierPoolStatus(id, supplierId);
  if (pool === null) {
    throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود.");
  }

  const allowed =
    (pool.status === "LOCKED" && toStatus === "SHIPPING") ||
    (pool.status === "SHIPPING" && toStatus === "DELIVERED");
  if (!allowed) {
    throw new ApiError(
      409,
      "INVALID_TRANSITION",
      "لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية."
    );
  }

  const resolvedNote = note !== undefined && note.length > 0 ? note : "تحديث من المورّد";
  const ok = await advanceSupplierPoolStatusTransaction(
    id,
    supplierId,
    pool.status,
    toStatus,
    resolvedNote
  );
  if (!ok) {
    throw new ApiError(
      409,
      "INVALID_TRANSITION",
      "لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية."
    );
  }
  return { id, status: toStatus };
}

export async function confirmSupplierPickup(supplierId: string, pickupCode: string) {
  const found = await findParticipationForSupplierPickup(pickupCode, supplierId);
  if (found === null) {
    throw new ApiError(404, "NOT_FOUND", "العنصر غير موجود.");
  }
  if (found.isPickedUp) {
    throw new ApiError(409, "ALREADY_PICKED_UP", "تم تأكيد استلام هذا الكود مسبقاً.");
  }
  if (found.pool.status !== "SHIPPING" && found.pool.status !== "DELIVERED") {
    throw new ApiError(
      409,
      "POOL_NOT_READY",
      "الجمعية لم تُشحن بعد، لا يمكن تأكيد الاستلام."
    );
  }

  const pickedUpAt = new Date();
  const count = await markParticipationPickedUp(found.id, supplierId, pickedUpAt);
  if (count === 0) {
    throw new ApiError(409, "ALREADY_PICKED_UP", "تم تأكيد استلام هذا الكود مسبقاً.");
  }

  return {
    id: found.id,
    poolId: found.poolId,
    neighborName: found.neighborName,
    units: found.units,
    pickedUpAt: pickedUpAt.toISOString(),
  };
}

export async function getSupplierProfile(supplierId: string) {
  const s = await findSupplierProfileById(supplierId);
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
