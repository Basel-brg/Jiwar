import { z } from "zod";
import type {
  ComputedPricingSummary,
  PoolCategory,
  PoolStatus,
  PoolSummaryCardContract,
  PriceTierContract,
  SupplierVerificationStatus,
} from "@/types/contracts";
import {
  PoolCategorySchema,
  PoolDetailResponseSchema,
  PoolStatusSchema,
  PoolSummaryResponseSchema,
  PriceTierResponseSchema,
  PricingResponseSchema,
  StatusLogResponseSchema,
  toPoolDetailView,
  toStatusLogView,
  type PoolDetailViewContract,
  type PoolStatusLogView,
} from "@/features/pools/schemas";

export {
  CATEGORY_LABELS,
  CheckDuplicateQuerySchema,
  CreatePoolInputSchema,
  HomeFilterQuerySchema,
  PoolCategorySchema,
  PoolStatusSchema,
  STATUS_LABELS,
  SYRIAN_CITIES,
  toPoolDetailView,
  toStatusLogView,
  type CreatePoolInput,
  type CreatePoolResult,
  type DuplicatePoolCheckResult,
  type PoolDetailViewContract,
  type PoolStatusLogView,
  type PublicParticipantView,
} from "@/features/pools/schemas";
export {
  checkNeighborhoodDuplicatePool,
  fetchPoolDetailBySlug,
  fetchPublicPools,
  submitCreatePool,
} from "@/features/pools/ui/pools-client";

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

const REQUEST_TIMEOUT_MS = 12_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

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
