import { z } from "zod";
import type {
  ComputedPricingSummary,
  DuplicateConflictType,
  PoolCategory,
  PoolStatus,
  PoolSummaryCardContract,
  PriceTierContract,
  SupplierVerificationStatus,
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
// Strict Zod Input Schemas (.trim() + .strict() per CLAUDE.md)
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
]);

export const HomeFilterQuerySchema = z
  .object({
    city: z.string().trim().max(60).optional(),
    neighborhood: z.string().trim().max(80).optional(),
    category: z.string().trim().max(30).optional(),
    q: z.string().trim().max(120).optional(),
  })
  .strict();

export const JoinPoolInputSchema = z
  .object({
    neighborName: z
      .string()
      .trim()
      .min(3, "يرجى إدخال الاسم الكامل (3 أحرف على الأقل)")
      .max(80, "الاسم طويل جداً"),
    phone: z
      .string()
      .trim()
      .regex(
        /^09\d{8}$/,
        "يرجى إدخال رقم موبايل سوري صحيح مكوّن من 10 أرقام يبدأ بـ 09"
      ),
    units: z
      .number()
      .int("عدد الحصص يجب أن يكون رقماً صحيحاً")
      .min(1, "يجب حجز حصة واحدة على الأقل")
      .max(20, "الحد الأقصى للحجز الفردي 20 حصة"),
  })
  .strict();

export type JoinPoolInput = z.infer<typeof JoinPoolInputSchema>;

export const CheckDuplicateQuerySchema = z
  .object({
    city: z.string().trim().min(2, "يرجى اختيار المدينة").max(60),
    neighborhood: z.string().trim().min(2, "يرجى إدخال اسم الحي").max(80),
    serviceId: z.string().trim().min(2, "يرجى اختيار العرض المعتمد").max(100),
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

export const PickupCodeQuerySchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        /^JW-\d{4}$/,
        "يرجى إدخال كود استلام صحيح بصيغة JW-XXXX"
      ),
  })
  .strict();

// ============================================================================
// Frontend View Contracts (Composed cleanly on top of src/types/contracts.ts)
// ============================================================================

export interface PublicParticipantView {
  id: string;
  displayName: string; // Abbreviated neighbor name ONLY — never phone!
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

export interface PickupPassReceipt {
  pickupCode: string;
  neighborName: string;
  maskedPhone: string;
  units: number;
  poolSlug: string;
  poolTitle: string;
  unitLabel: string;
  city: string;
  neighborhood: string;
  pickupPoint: string;
  supplierName: string;
  activePriceCents: number;
  basePriceCents: number;
  totalSavedByNeighborhoodCents: number;
  poolStatus: PoolStatus;
  isPickedUp: boolean;
  pickedUpAt: string | null;
  createdAt: string;
}

export interface JoinPoolResult {
  pool: PoolDetailViewContract;
  receipt: PickupPassReceipt;
}

export interface VerifiedSupplierServiceView {
  id: string;
  supplierId: string;
  supplierName: string;
  citiesCovered: string[];
  title: string;
  description: string;
  category: PoolCategory;
  unitLabel: string;
  imageUrl: string;
  basePriceCents: number;
  maxUnits: number;
  tiers: PriceTierContract[];
}

export interface VerifiedSupplierView {
  id: string;
  companyName: string;
  bio: string;
  citiesCovered: string[];
  verificationStatus: SupplierVerificationStatus;
  verifiedAt: string | null;
  verifiedDocsSummary: string;
  services: VerifiedSupplierServiceView[];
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

export interface TrackBookingViewContract {
  pickupCode: string;
  neighborName: string;
  maskedPhone: string;
  units: number;
  isPickedUp: boolean;
  pickedUpAt: string | null;
  createdAt: string;
  unitPriceCents: number;
  totalAmountCents: number;
  totalSavedByNeighborCents: number;
  poolSlug: string;
  poolTitle: string;
  unitLabel: string;
  category: PoolCategory;
  city: string;
  neighborhood: string;
  pickupPoint: string;
  supplierName: string;
  supplierVerified: boolean;
  status: PoolStatus;
  claimedUnits: number;
  maxUnits: number;
  expiresAt: string;
  pricing: ComputedPricingSummary;
  statusLogs: PoolStatusLogView[];
}

// ============================================================================
// Privacy Helpers (Strict RBAC compliance: never expose full phone numbers)
// ============================================================================

export function maskSyrianPhone(phone: string): string {
  const digits = phone.trim();
  if (digits.length < 7) {
    return "09****";
  }
  const start = digits.slice(0, 4);
  const end = digits.slice(-3);
  return `${start}***${end}`;
}

export function abbreviateArabicName(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  const first = parts[0];
  const second = parts[1];
  if (first === undefined) {
    return "جار من الحي";
  }
  if (second === undefined) {
    return first;
  }
  return `${first} ${second.charAt(0)}.`;
}

// ============================================================================
// Safe Runtime Parsers (Zero `any`, zero `as Type` casts, zero `!`)
// Shapes mirror src/types/contracts.ts exactly.
// ============================================================================

const PriceTierResponseSchema = z.object({
  id: z.string(),
  minUnits: z.number(),
  priceCents: z.number(),
});

const PricingResponseSchema = z.object({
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

const PoolSummaryResponseSchema = z.object({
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

const ParticipantResponseSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  units: z.number(),
  createdAt: z.string(),
});

const StatusLogResponseSchema = z.object({
  id: z.string(),
  fromStatus: PoolStatusSchema.nullable(),
  toStatus: PoolStatusSchema,
  note: z.string(),
  actorRole: z.string(),
  createdAt: z.string(),
});

const PoolDetailResponseSchema = PoolSummaryResponseSchema.extend({
  serviceId: z.string(),
  participants: z.array(ParticipantResponseSchema),
  statusLogs: z.array(StatusLogResponseSchema),
});

function toStatusLogView(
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

function toPoolDetailView(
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

// ============================================================================
// HTTP Layer: timeout + res.ok + nested error envelope
// ============================================================================

const REQUEST_TIMEOUT_MS = 12_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Error carrying the server error envelope fields so callers can branch on `code`. */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly details: unknown;
  readonly existingPool: PoolSummaryCardContract | null;

  constructor(
    message: string,
    status: number,
    code: string | null,
    details: unknown,
    existingPool: PoolSummaryCardContract | null
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.existingPool = existingPool;
  }
}

interface ParsedErrorEnvelope {
  code: string | null;
  message: string | null;
  details: unknown;
  existingPool: PoolSummaryCardContract | null;
}

function parseErrorEnvelope(payload: unknown): ParsedErrorEnvelope {
  const empty: ParsedErrorEnvelope = {
    code: null,
    message: null,
    details: undefined,
    existingPool: null,
  };
  if (!isRecord(payload)) {
    return empty;
  }
  const err = payload.error;
  if (typeof err === "string" && err.length > 0) {
    return { ...empty, message: err };
  }
  if (!isRecord(err)) {
    return empty;
  }
  const parsedPool = PoolSummaryResponseSchema.safeParse(err.existingPool);
  return {
    code: typeof err.code === "string" ? err.code : null,
    message:
      typeof err.message === "string" && err.message.length > 0
        ? err.message
        : null,
    details: err.details,
    existingPool: parsedPool.success ? parsedPool.data : null,
  };
}

export function extractApiErrorMessage(
  payload: unknown,
  fallback: string
): string {
  return parseErrorEnvelope(payload).message ?? fallback;
}

interface JsonResult {
  res: Response;
  payload: unknown;
}

async function requestJson(url: string, init: RequestInit): Promise<JsonResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const payload: unknown = await res.json().catch(() => null);
    return { res, payload };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("انتهت مهلة الاتصال بالخادم، يرجى المحاولة مرة أخرى");
    }
    throw new Error("تعذّر الاتصال بالخادم، تحقق من اتصالك بالإنترنت وحاول مجدداً");
  } finally {
    clearTimeout(timer);
  }
}

function toRequestError(
  res: Response,
  payload: unknown,
  fallback: string
): ApiRequestError {
  const env = parseErrorEnvelope(payload);
  return new ApiRequestError(
    env.message ?? fallback,
    res.status,
    env.code,
    env.details,
    env.existingPool
  );
}

const MALFORMED_MESSAGE = "استجابة الخادم غير مفهومة، يرجى إعادة المحاولة لاحقاً";

function getJsonHeaders(): Record<string, string> {
  return { "Content-Type": "application/json", Accept: "application/json" };
}

// ============================================================================
// Public API Client Functions (Server-first only; no local fallbacks)
// ============================================================================

export async function fetchPublicPools(filters?: {
  city?: string;
  neighborhood?: string;
  category?: string;
  q?: string;
}): Promise<PoolSummaryCardContract[]> {
  const validatedFilters = HomeFilterQuerySchema.parse({
    city: filters?.city,
    neighborhood: filters?.neighborhood,
    category: filters?.category,
    q: filters?.q,
  });

  const params = new URLSearchParams();
  if (
    validatedFilters.city !== undefined &&
    validatedFilters.city.length > 0 &&
    validatedFilters.city !== "الكل"
  ) {
    params.set("city", validatedFilters.city);
  }
  if (
    validatedFilters.neighborhood !== undefined &&
    validatedFilters.neighborhood.length > 0
  ) {
    params.set("neighborhood", validatedFilters.neighborhood);
  }
  if (
    validatedFilters.category !== undefined &&
    validatedFilters.category.length > 0 &&
    validatedFilters.category !== "ALL"
  ) {
    params.set("category", validatedFilters.category);
  }
  if (validatedFilters.q !== undefined && validatedFilters.q.length > 0) {
    params.set("q", validatedFilters.q);
  }

  const qs = params.toString();
  const url = qs.length > 0 ? `/api/pools?${qs}` : "/api/pools";

  const { res, payload } = await requestJson(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    throw toRequestError(res, payload, "تعذّر تحميل جمعيات الأحياء حالياً");
  }

  const parsed = z
    .object({ pools: z.array(PoolSummaryResponseSchema) })
    .safeParse(payload);
  if (!parsed.success) {
    throw new Error(MALFORMED_MESSAGE);
  }
  return parsed.data.pools;
}

export async function fetchPoolDetailBySlug(
  slug: string
): Promise<PoolDetailViewContract | null> {
  const cleanSlug = slug.trim();
  if (cleanSlug.length === 0) {
    return null;
  }

  const { res, payload } = await requestJson(
    `/api/pools/${encodeURIComponent(cleanSlug)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    }
  );
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw toRequestError(res, payload, "تعذّر تحميل تفاصيل الجمعية حالياً");
  }

  const parsed = z
    .object({ pool: PoolDetailResponseSchema })
    .safeParse(payload);
  if (!parsed.success) {
    throw new Error(MALFORMED_MESSAGE);
  }
  return toPoolDetailView(parsed.data.pool);
}

const JoinResponseSchema = z.object({
  participation: z.object({
    id: z.string(),
    neighborName: z.string(),
    maskedPhone: z.string(),
    units: z.number(),
    pickupCode: z.string().trim().min(1),
    createdAt: z.string(),
  }),
  pool: PoolDetailResponseSchema,
});

function describeJoinError(err: ApiRequestError): string {
  if (err.code === "INSUFFICIENT_UNITS" && isRecord(err.details)) {
    const remaining = err.details.remainingUnits;
    if (typeof remaining === "number") {
      return remaining > 0
        ? `المتبقي في الجمعية ${remaining} حصة فقط`
        : "اكتملت حصص هذه الجمعية";
    }
  }
  return err.message;
}

export async function submitJoinPool(
  slug: string,
  rawInput: JoinPoolInput
): Promise<JoinPoolResult> {
  const parsedInput = JoinPoolInputSchema.parse(rawInput);

  const { res, payload } = await requestJson(
    `/api/pools/${encodeURIComponent(slug.trim())}/join`,
    {
      method: "POST",
      headers: getJsonHeaders(),
      body: JSON.stringify(parsedInput),
    }
  );
  if (!res.ok) {
    const err = toRequestError(
      res,
      payload,
      res.status === 409
        ? "لم يعد هناك عدد كافٍ من المقاعد المتاحة في هذه الجمعية"
        : "تعذّر إتمام الانضمام للحملة، يرجى المحاولة مرة أخرى"
    );
    throw new Error(describeJoinError(err));
  }

  const parsed = JoinResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error("لم يصلنا كود الاستلام من الخادم، يرجى التحقق من حجزك لاحقاً");
  }

  const pool = toPoolDetailView(parsed.data.pool);
  const participation = parsed.data.participation;
  return {
    pool,
    receipt: {
      pickupCode: participation.pickupCode,
      neighborName: participation.neighborName,
      maskedPhone: participation.maskedPhone,
      units: participation.units,
      poolSlug: pool.slug,
      poolTitle: pool.title,
      unitLabel: pool.unitLabel,
      city: pool.city,
      neighborhood: pool.neighborhood,
      pickupPoint: pool.pickupPoint,
      supplierName: pool.supplierName,
      activePriceCents: pool.pricing.activePriceCents,
      basePriceCents: pool.basePriceCents,
      totalSavedByNeighborhoodCents: pool.pricing.totalNeighborhoodSavedCents,
      poolStatus: pool.status,
      isPickedUp: false,
      pickedUpAt: null,
      createdAt: participation.createdAt,
    },
  };
}

const SupplierServiceResponseSchema = z.object({
  id: z.string(),
  supplierId: z.string(),
  title: z.string(),
  description: z.string(),
  category: PoolCategorySchema,
  unitLabel: z.string(),
  imageUrl: z.string(),
  basePriceCents: z.number(),
  maxUnits: z.number(),
  lowestTierPriceCents: z.number(),
  tiers: z.array(PriceTierResponseSchema),
});

const SupplierResponseSchema = z.object({
  id: z.string(),
  companyName: z.string(),
  bio: z.string(),
  citiesCovered: z.array(z.string()),
  verifiedAt: z.string().nullable(),
  services: z.array(SupplierServiceResponseSchema),
});

export async function fetchVerifiedSuppliers(): Promise<VerifiedSupplierView[]> {
  const { res, payload } = await requestJson("/api/suppliers", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    throw toRequestError(res, payload, "تعذّر تحميل قائمة المورّدين الموثّقين");
  }

  const parsed = z
    .object({ suppliers: z.array(SupplierResponseSchema) })
    .safeParse(payload);
  if (!parsed.success) {
    throw new Error(MALFORMED_MESSAGE);
  }

  // The public endpoint only returns APPROVED suppliers (CLAUDE.md Rule 1).
  return parsed.data.suppliers.map((s) => ({
    id: s.id,
    companyName: s.companyName,
    bio: s.bio,
    citiesCovered: s.citiesCovered,
    verificationStatus: "APPROVED",
    verifiedAt: s.verifiedAt,
    verifiedDocsSummary: "سجل تجاري ورخصة مزاولة مفحوصة من إدارة جِوار",
    services: s.services.map((srv) => ({
      id: srv.id,
      supplierId: srv.supplierId,
      supplierName: s.companyName,
      citiesCovered: s.citiesCovered,
      title: srv.title,
      description: srv.description,
      category: srv.category,
      unitLabel: srv.unitLabel,
      imageUrl: srv.imageUrl,
      basePriceCents: srv.basePriceCents,
      maxUnits: srv.maxUnits,
      tiers: srv.tiers,
    })),
  }));
}

const DuplicateCheckResponseSchema = z.object({
  hasConflict: z.boolean(),
  conflictType: z.enum(["SAME_SERVICE", "SAME_CATEGORY"]).nullable(),
  message: z.string().nullable(),
  existingPool: PoolSummaryResponseSchema.nullable(),
});

export async function checkNeighborhoodDuplicatePool(rawQuery: {
  city: string;
  neighborhood: string;
  serviceId: string;
}): Promise<DuplicatePoolCheckResult> {
  const noConflict: DuplicatePoolCheckResult = {
    hasConflict: false,
    conflictType: null,
    message: null,
    existingPool: null,
  };
  const parsedQuery = CheckDuplicateQuerySchema.safeParse(rawQuery);
  if (!parsedQuery.success) {
    return noConflict;
  }

  const params = new URLSearchParams({
    city: parsedQuery.data.city,
    neighborhood: parsedQuery.data.neighborhood,
    serviceId: parsedQuery.data.serviceId,
  });

  const { res, payload } = await requestJson(
    `/api/pools/check-duplicate?${params.toString()}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    }
  );
  if (!res.ok) {
    throw toRequestError(res, payload, "تعذّر التحقق من جمعيات الحي الحالية");
  }

  const parsed = DuplicateCheckResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(MALFORMED_MESSAGE);
  }
  const data = parsed.data;
  if (!data.hasConflict || data.conflictType === null || data.existingPool === null) {
    return noConflict;
  }
  return {
    hasConflict: true,
    conflictType: data.conflictType,
    message: data.message,
    existingPool: data.existingPool,
  };
}

const DEFAULT_DUPLICATE_MESSAGE =
  "يوجد جمعية مفتوحة حالياً في حيك ولا يزال متاحاً الانضمام إليها!";

export async function submitCreatePool(
  rawInput: CreatePoolInput
): Promise<CreatePoolResult> {
  const parsedInput = CreatePoolInputSchema.parse(rawInput);

  const { res, payload } = await requestJson("/api/pools", {
    method: "POST",
    headers: getJsonHeaders(),
    body: JSON.stringify(parsedInput),
  });

  if (!res.ok) {
    const err = toRequestError(
      res,
      payload,
      "تعذّر إنشاء الجمعية، يرجى التحقق من البيانات"
    );
    if (res.status === 409 && err.existingPool !== null) {
      if (err.code === "ACTIVE_POOL_IN_NEIGHBORHOOD") {
        return {
          ok: false,
          reason: "DUPLICATE_NEIGHBORHOOD_POOL",
          conflictType: "SAME_SERVICE",
          message: err.message.length > 0 ? err.message : DEFAULT_DUPLICATE_MESSAGE,
          existingPool: err.existingPool,
        };
      }
      if (err.code === "SAME_CATEGORY_POOL_IN_NEIGHBORHOOD") {
        return {
          ok: false,
          reason: "DUPLICATE_NEIGHBORHOOD_POOL",
          conflictType: "SAME_CATEGORY",
          message: err.message.length > 0 ? err.message : DEFAULT_DUPLICATE_MESSAGE,
          existingPool: err.existingPool,
        };
      }
    }
    throw err;
  }

  const parsed = z
    .object({ pool: PoolSummaryResponseSchema })
    .safeParse(payload);
  if (!parsed.success) {
    throw new Error(MALFORMED_MESSAGE);
  }
  return { ok: true, pool: parsed.data.pool };
}

const TrackResponseSchema = z.object({
  pickupCode: z.string(),
  neighborName: z.string(),
  maskedPhone: z.string(),
  units: z.number(),
  isPickedUp: z.boolean(),
  pickedUpAt: z.string().nullable(),
  createdAt: z.string(),
  unitPriceCents: z.number(),
  totalAmountCents: z.number(),
  totalSavedByNeighborCents: z.number(),
  pool: z.object({
    id: z.string(),
    slug: z.string(),
    title: z.string(),
    category: PoolCategorySchema,
    unitLabel: z.string(),
    city: z.string(),
    neighborhood: z.string(),
    pickupPoint: z.string(),
    supplierName: z.string(),
    supplierVerified: z.boolean(),
    status: PoolStatusSchema,
    claimedUnits: z.number(),
    maxUnits: z.number(),
    basePriceCents: z.number(),
    expiresAt: z.string(),
    pricing: PricingResponseSchema,
    statusLogs: z.array(StatusLogResponseSchema),
  }),
});

export async function fetchTrackingByPickupCode(
  rawCode: string
): Promise<TrackBookingViewContract | null> {
  const parsedCode = PickupCodeQuerySchema.parse({ code: rawCode });

  const { res, payload } = await requestJson(
    `/api/track/${encodeURIComponent(parsedCode.code)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    }
  );
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw toRequestError(res, payload, "تعذّر جلب بيانات كود الاستلام حالياً");
  }

  const parsed = TrackResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(MALFORMED_MESSAGE);
  }
  const t = parsed.data;
  return {
    pickupCode: t.pickupCode,
    neighborName: t.neighborName,
    maskedPhone: t.maskedPhone,
    units: t.units,
    isPickedUp: t.isPickedUp,
    pickedUpAt: t.pickedUpAt,
    createdAt: t.createdAt,
    unitPriceCents: t.unitPriceCents,
    totalAmountCents: t.totalAmountCents,
    totalSavedByNeighborCents: t.totalSavedByNeighborCents,
    poolSlug: t.pool.slug,
    poolTitle: t.pool.title,
    unitLabel: t.pool.unitLabel,
    category: t.pool.category,
    city: t.pool.city,
    neighborhood: t.pool.neighborhood,
    pickupPoint: t.pool.pickupPoint,
    supplierName: t.pool.supplierName,
    supplierVerified: t.pool.supplierVerified,
    status: t.pool.status,
    claimedUnits: t.pool.claimedUnits,
    maxUnits: t.pool.maxUnits,
    expiresAt: t.pool.expiresAt,
    pricing: t.pool.pricing,
    statusLogs: t.pool.statusLogs.map(toStatusLogView),
  };
}
