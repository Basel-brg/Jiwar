import { z } from "zod";
import type {
  DuplicateConflictType,
  PoolCategory,
  PoolStatus,
  PoolSummaryCardContract,
} from "@/types/contracts";

// ============================================================================
// Shared UI Metadata & Labels
// ============================================================================

export const CATEGORY_LABELS: Readonly<Record<PoolCategory, string>> = {
  SOLAR: "طاقة شمسية",
  FUEL: "تدفئة ومازوت",
  GROCERIES: "مونة البيت",
  UNIVERSITY: "مستلزمات جامعية",
};

export const STATUS_LABELS: Readonly<Record<PoolStatus, string>> = {
  OPEN: "مفتوحة للانضمام",
  LOCKED: "اكتمل العدد وقُفل السعر",
  SHIPPING: "قيد التوصيل للحي",
  DELIVERED: "تم التسليم في نقطة الحي",
  EXPIRED: "انتهت المهلة دون اكتمال العدد",
};

export const SYRIAN_CITIES: readonly string[] = [
  "حلب",
  "دمشق",
  "حمص",
  "اللاذقية",
  "حماة",
  "طرطوس",
];

// ============================================================================
// Input & Query Zod Schemas (.trim() + .strict())
// ============================================================================

export const PoolCategorySchema = z.enum([
  "SOLAR",
  "FUEL",
  "GROCERIES",
  "UNIVERSITY",
]);

export const PoolStatusSchema = z.enum([
  "OPEN",
  "LOCKED",
  "SHIPPING",
  "DELIVERED",
  "EXPIRED",
]);

export const HomeFilterQuerySchema = z
  .object({
    city: z.string().trim().max(60).optional(),
    neighborhood: z.string().trim().max(80).optional(),
    category: z.string().trim().max(30).optional(),
    q: z.string().trim().max(120).optional(),
  })
  .strict();

export const listPoolsQuerySchema = z
  .object({
    city: z.string().trim().max(60).optional(),
    neighborhood: z.string().trim().max(60).optional(),
    category: PoolCategorySchema.optional(),
    status: PoolStatusSchema.default("OPEN"),
    q: z.string().trim().max(80).optional(),
  })
  .strict();

export const CheckDuplicateQuerySchema = z
  .object({
    city: z.string().trim().min(2, "يرجى اختيار المدينة").max(60),
    neighborhood: z.string().trim().min(2, "يرجى إدخال اسم الحي").max(80),
    serviceId: z.string().trim().min(2, "يرجى اختيار العرض المعتمد").max(100),
  })
  .strict();

export const checkDuplicateQuerySchema = z
  .object({
    serviceId: z.string().trim().min(1).max(64),
    city: z.string().trim().min(2).max(60),
    neighborhood: z.string().trim().min(2).max(60),
  })
  .strict();

export const CreatePoolInputSchema = z
  .object({
    serviceId: z
      .string()
      .trim()
      .min(2, "يرجى اختيار خدمة من مورّد موثّق قانونياً"),
    city: z.string().trim().min(2, "يرجى اختيار المدينة").max(60),
    neighborhood: z
      .string()
      .trim()
      .min(2, "يرجى كتابة اسم الحي بدقة")
      .max(80),
    pickupPoint: z
      .string()
      .trim()
      .min(8, "يرجى تحديد نقطة الاستلام في الحي بوضوح (8 أحرف على الأقل)")
      .max(180, "وصف نقطة الاستلام طويل جداً"),
    confirmDistinctService: z.boolean().optional(),
  })
  .strict();

export type CreatePoolInput = z.infer<typeof CreatePoolInputSchema>;

export const createPoolBodySchema = z
  .object({
    serviceId: z.string().trim().min(1).max(64),
    city: z.string().trim().min(2).max(60),
    neighborhood: z.string().trim().min(2).max(60),
    pickupPoint: z.string().trim().min(3).max(120),
    expiresInHours: z.number().int().min(12).max(336).default(72),
    confirmDistinctService: z.boolean().default(false),
  })
  .strict();

export const poolSlugParamsSchema = z
  .object({ slug: z.string().trim().min(1).max(120) })
  .strict();

// ============================================================================
// Response Schemas & View Contracts
// ============================================================================

export const PriceTierResponseSchema = z.object({
  id: z.string(),
  minUnits: z.number(),
  priceCents: z.number(),
});

export const PricingResponseSchema = z.object({
  basePriceCents: z.number(),
  activePriceCents: z.number(),
  lowestTierPriceCents: z.number(),
  discountPercent: z.number(),
  totalNeighborhoodSavedCents: z.number(),
  activeTierIndex: z.number(),
  nextTier: z
    .object({
      minUnits: z.number(),
      priceCents: z.number(),
      unitsRemaining: z.number(),
    })
    .nullable(),
});

export const PoolSummaryResponseSchema = z.object({
  id: z.string(),
  slug: z.string(),
  serviceId: z.string().optional(),
  title: z.string(),
  description: z.string(),
  category: PoolCategorySchema,
  unitLabel: z.string(),
  city: z.string(),
  neighborhood: z.string(),
  pickupPoint: z.string(),
  supplierId: z.string(),
  supplierName: z.string(),
  supplierVerified: z.boolean(),
  imageUrl: z.string(),
  basePriceCents: z.number(),
  maxUnits: z.number(),
  claimedUnits: z.number(),
  status: PoolStatusSchema,
  expiresAt: z.string(),
  tiers: z.array(PriceTierResponseSchema),
  pricing: PricingResponseSchema,
});

export const ParticipantResponseSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  units: z.number(),
  createdAt: z.string(),
});

export const StatusLogResponseSchema = z.object({
  id: z.string(),
  fromStatus: PoolStatusSchema.nullable(),
  toStatus: PoolStatusSchema,
  note: z.string(),
  actorRole: z.string(),
  createdAt: z.string(),
});

export const PoolDetailResponseSchema = PoolSummaryResponseSchema.extend({
  serviceId: z.string(),
  participants: z.array(ParticipantResponseSchema),
  statusLogs: z.array(StatusLogResponseSchema),
});

export const DuplicateCheckResponseSchema = z.object({
  hasConflict: z.boolean(),
  conflictType: z.enum(["SAME_SERVICE", "SAME_CATEGORY"]).nullable(),
  message: z.string().nullable(),
  existingPool: PoolSummaryResponseSchema.nullable(),
});

export interface PublicParticipantView {
  id: string;
  displayName: string;
  units: number;
  joinedAt: string;
}

export interface PoolStatusLogView {
  id: string;
  /** Maps the backend `toStatus`. */
  status: PoolStatus;
  fromStatus: PoolStatus | null;
  actorRole: string;
  note: string;
  createdAt: string;
}

export interface PoolDetailViewContract extends PoolSummaryCardContract {
  serviceId: string;
  participations: PublicParticipantView[];
  statusLogs: PoolStatusLogView[];
}

export interface DuplicatePoolCheckResult {
  hasConflict: boolean;
  conflictType: DuplicateConflictType | null;
  message: string | null;
  existingPool: PoolSummaryCardContract | null;
}

export type CreatePoolResult =
  | {
      ok: true;
      pool: PoolSummaryCardContract;
    }
  | {
      ok: false;
      reason: "DUPLICATE_NEIGHBORHOOD_POOL";
      conflictType: DuplicateConflictType;
      message: string;
      existingPool: PoolSummaryCardContract;
    };

export function toStatusLogView(
  log: z.infer<typeof StatusLogResponseSchema>
): PoolStatusLogView {
  return {
    id: log.id,
    status: log.toStatus,
    fromStatus: log.fromStatus,
    note: log.note,
    actorRole: log.actorRole,
    createdAt: log.createdAt,
  };
}

export function toPoolDetailView(
  parsed: z.infer<typeof PoolDetailResponseSchema>
): PoolDetailViewContract {
  return {
    id: parsed.id,
    slug: parsed.slug,
    serviceId: parsed.serviceId,
    title: parsed.title,
    description: parsed.description,
    category: parsed.category,
    unitLabel: parsed.unitLabel,
    city: parsed.city,
    neighborhood: parsed.neighborhood,
    pickupPoint: parsed.pickupPoint,
    supplierId: parsed.supplierId,
    supplierName: parsed.supplierName,
    supplierVerified: parsed.supplierVerified,
    imageUrl: parsed.imageUrl,
    basePriceCents: parsed.basePriceCents,
    maxUnits: parsed.maxUnits,
    claimedUnits: parsed.claimedUnits,
    status: parsed.status,
    expiresAt: parsed.expiresAt,
    tiers: parsed.tiers,
    pricing: parsed.pricing,
    participations: parsed.participants.map((p) => ({
      id: p.id,
      displayName: p.displayName,
      units: p.units,
      joinedAt: p.createdAt,
    })),
    statusLogs: parsed.statusLogs.map(toStatusLogView),
  };
}
