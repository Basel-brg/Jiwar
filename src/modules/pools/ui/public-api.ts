import { z } from "zod";
import { calculatePoolPricing } from "@/lib/pricing";
import { buildNormalizedLocationKey } from "@/lib/location";
import { PROTOTYPE_POOLS } from "@/modules/pools/data/prototype-pools";
import type {
  ComputedPricingSummary,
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
        "يرجى إدخال كود استلام صحيح بصيغة JW-XXXX (مثال: JW-4829)"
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
  status: PoolStatus;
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
  verifiedAt: string;
  verifiedDocsSummary: string;
  services: VerifiedSupplierServiceView[];
}

export interface DuplicatePoolCheckResult {
  hasActivePool: boolean;
  matchKind: "NONE" | "EXACT_SERVICE" | "SAME_CATEGORY";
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
// Prototype Seed Data (Used ONLY if Backend API route is not mounted yet)
// ============================================================================

const PROTOTYPE_SUPPLIERS: readonly VerifiedSupplierView[] = [
  {
    id: "sup-nour",
    companyName: "شركة النور للطاقة البديلة",
    bio: "وكيل معتمد لبطاريات الليثيوم والأنبوبية والإنفرترات المنزلية مع فحص فني وضمان حقيقي مختوم عند التسليم في الحي.",
    citiesCovered: ["حلب", "دمشق", "حمص"],
    verificationStatus: "APPROVED",
    verifiedAt: "2026-10-12T09:00:00.000Z",
    verifiedDocsSummary: "سجل تجاري صناعي رقم 41820 + رخصة استيراد مفحوصة",
    services: [
      {
        id: "srv-nour-battery-200ah",
        supplierId: "sup-nour",
        supplierName: "شركة النور للطاقة البديلة",
        citiesCovered: ["حلب", "دمشق", "حمص"],
        title: "بطارية طاقة شمسية أنبوبية 200Ah كفالة سنتين",
        description:
          "توريد مباشر من مستودع الوكيل المعتمد مع فحص فولتاج عند نقطة التسليم في الحي.",
        category: "SOLAR",
        unitLabel: "بطارية 200Ah",
        imageUrl: "/images/pools/solar-battery.jpg",
        basePriceCents: 9500,
        maxUnits: 10,
        tiers: [
          { id: "t1", minUnits: 1, priceCents: 9500 },
          { id: "t2", minUnits: 4, priceCents: 8200 },
          { id: "t3", minUnits: 8, priceCents: 7000 },
        ],
      },
      {
        id: "srv-nour-panel-550w",
        supplierId: "sup-nour",
        supplierName: "شركة النور للطاقة البديلة",
        citiesCovered: ["حلب", "دمشق", "حمص"],
        title: "لوح طاقة شمسية مونو كريستال 550W وجهين",
        description:
          "ألواح نخب أول عالية الكفاءة مقاومة للغبار والحرارة مع شهادة منشأ وفحص أمبير مباشر.",
        category: "SOLAR",
        unitLabel: "لوح 550W",
        imageUrl: "/images/pools/solar-battery.jpg",
        basePriceCents: 8800,
        maxUnits: 12,
        tiers: [
          { id: "sp1", minUnits: 1, priceCents: 8800 },
          { id: "sp2", minUnits: 5, priceCents: 7600 },
          { id: "sp3", minUnits: 10, priceCents: 6700 },
        ],
      },
    ],
  },
  {
    id: "sup-sham-energy",
    companyName: "مؤسسة الشام للمحروقات المرخّصة",
    bio: "توزيع مازوت تدفئة منزلي مفحوص النقاوة عبر صهاريج مزوّدة بعدّادات رقمية مختومة تصل مباشرة لنقطة تجمع الحارة.",
    citiesCovered: ["دمشق", "حمص", "حماة"],
    verificationStatus: "APPROVED",
    verifiedAt: "2026-10-18T11:30:00.000Z",
    verifiedDocsSummary: "ترخيص توزيع محروقات رسمي + شهادة معايرة عدّاد رقمي",
    services: [
      {
        id: "srv-sham-fuel-200l",
        supplierId: "sup-sham-energy",
        supplierName: "مؤسسة الشام للمحروقات المرخّصة",
        citiesCovered: ["دمشق", "حمص", "حماة"],
        title: "حصة مازوت تدفئة نقي (برميل 200 لتر) مع تعبئة بالحي",
        description:
          "صهريج موثّق بعدّاد رقمي مختوم يصل مباشرة لحارتكم لتوفير أجور النقل الفردي.",
        category: "FUEL",
        unitLabel: "حصة 200 لتر",
        imageUrl: "/images/pools/heating-fuel.jpg",
        basePriceCents: 11000,
        maxUnits: 12,
        tiers: [
          { id: "f1", minUnits: 1, priceCents: 11000 },
          { id: "f2", minUnits: 5, priceCents: 9600 },
          { id: "f3", minUnits: 10, priceCents: 8400 },
        ],
      },
    ],
  },
  {
    id: "sup-baraka",
    companyName: "معاصر البركة للمونة الغذائية",
    bio: "تعبئة وتوريد زيت الزيتون البكر ومونة الشتاء السورية مباشرة من المعصرة والمزارع المرخّصة إلى عائلات الأحياء بدون وسطاء.",
    citiesCovered: ["حمص", "حلب", "دمشق", "طرطوس"],
    verificationStatus: "APPROVED",
    verifiedAt: "2026-10-25T14:00:00.000Z",
    verifiedDocsSummary: "ترخيص صحي غذائي + شهادة مخبرية لنسبة الحموضة (< 0.8%)",
    services: [
      {
        id: "srv-baraka-olive-16kg",
        supplierId: "sup-baraka",
        supplierName: "معاصر البركة للمونة الغذائية",
        citiesCovered: ["حمص", "حلب", "دمشق", "طرطوس"],
        title: "تنكة زيت زيتون بكر عصر أول (16 كغ صافٍ) — موسم جديد",
        description:
          "مفحوص الحموضة (< 0.8%) مباشرة من معاصر ريف إدلب وحماة الموثّقة بسعر المعصرة للحي.",
        category: "GROCERIES",
        unitLabel: "تنكة 16 كغ",
        imageUrl: "/images/pools/mouneh-olive.jpg",
        basePriceCents: 7200,
        maxUnits: 15,
        tiers: [
          { id: "m1", minUnits: 1, priceCents: 7200 },
          { id: "m2", minUnits: 6, priceCents: 6300 },
          { id: "m3", minUnits: 12, priceCents: 5400 },
        ],
      },
    ],
  },
  {
    id: "sup-qalam",
    companyName: "دار القلم للتجهيزات الجامعية",
    bio: "تجهيز طلاب كليات الهندسة والطب والعمارة بالحواسيب المصغّرة وأدوات الرسم الهندسي والمراجع بسعر مستودع الجملة.",
    citiesCovered: ["اللاذقية", "دمشق", "حلب", "حمص"],
    verificationStatus: "APPROVED",
    verifiedAt: "2026-11-02T10:15:00.000Z",
    verifiedDocsSummary: "سجل تجاري قرطاسية وتجهيزات علمية رقم 19044",
    services: [
      {
        id: "srv-qalam-eng-kit",
        supplierId: "sup-qalam",
        supplierName: "دار القلم للتجهيزات الجامعية",
        citiesCovered: ["اللاذقية", "دمشق", "حلب", "حمص"],
        title: "حقيبة الرسم الهندسي والقرطاسية الجامعية الكاملة",
        description:
          "مجمّعة لطلاب كليات الهندسة والعمارة بسعر مستودع الجملة مع تسليم أمام البوابة الرئيسية.",
        category: "UNIVERSITY",
        unitLabel: "حقيبة طالب كاملة",
        imageUrl: "/images/pools/university-kit.jpg",
        basePriceCents: 3800,
        maxUnits: 20,
        tiers: [
          { id: "u1", minUnits: 1, priceCents: 3800 },
          { id: "u2", minUnits: 8, priceCents: 3100 },
          { id: "u3", minUnits: 15, priceCents: 2600 },
        ],
      },
    ],
  },
];

const SERVICE_ID_BY_PROTOTYPE_SLUG: Readonly<Record<string, string>> = {
  "shahba-lithium-solar-200ah": "srv-nour-battery-200ah",
  "mezzeh-heating-fuel-200l": "srv-sham-fuel-200l",
  "inshaat-olive-oil-mouneh-16kg": "srv-baraka-olive-16kg",
  "tishreen-engineering-kit": "srv-qalam-eng-kit",
};

const STORAGE_POOLS_KEY = "jiwar_prototype_pools_v1";
const STORAGE_BOOKINGS_KEY = "jiwar_prototype_bookings_v1";

// ============================================================================
// Safe Runtime Parsers (Zero `any`, zero `as Type` casts, zero `!`)
// ============================================================================

const PriceTierResponseSchema = z.object({
  id: z.string(),
  minUnits: z.number(),
  priceCents: z.number(),
});

const PoolSummaryResponseSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  category: PoolCategorySchema,
  unitLabel: z.string(),
  city: z.string(),
  neighborhood: z.string(),
  pickupPoint: z.string(),
  supplierId: z.string(),
  supplierName: z.string(),
  supplierVerified: z.boolean().optional().default(true),
  imageUrl: z.string(),
  basePriceCents: z.number(),
  maxUnits: z.number(),
  claimedUnits: z.number(),
  status: PoolStatusSchema,
  expiresAt: z.string(),
  tiers: z.array(PriceTierResponseSchema),
});

function toPoolSummaryCard(
  parsed: z.infer<typeof PoolSummaryResponseSchema>
): PoolSummaryCardContract {
  return {
    ...parsed,
    pricing: calculatePoolPricing(
      parsed.basePriceCents,
      parsed.tiers,
      parsed.claimedUnits
    ),
  };
}

const ParticipantResponseSchema = z.object({
  id: z.string(),
  displayName: z.string().optional(),
  neighborName: z.string().optional(),
  units: z.number(),
  joinedAt: z.string().optional(),
  createdAt: z.string().optional(),
});

const StatusLogResponseSchema = z.object({
  id: z.string(),
  status: PoolStatusSchema,
  note: z.string().optional().default(""),
  createdAt: z.string(),
});

const PoolDetailResponseSchema = PoolSummaryResponseSchema.extend({
  serviceId: z.string().optional().default(""),
  participations: z.array(ParticipantResponseSchema).optional().default([]),
  statusLogs: z.array(StatusLogResponseSchema).optional().default([]),
});

function toPoolDetailView(
  parsed: z.infer<typeof PoolDetailResponseSchema>
): PoolDetailViewContract {
  const base = toPoolSummaryCard(parsed);
  return {
    ...base,
    serviceId:
      parsed.serviceId.length > 0
        ? parsed.serviceId
        : (SERVICE_ID_BY_PROTOTYPE_SLUG[parsed.slug] ?? "srv-verified"),
    participations: parsed.participations.map((p) => ({
      id: p.id,
      displayName:
        p.displayName ??
        (p.neighborName !== undefined
          ? abbreviateArabicName(p.neighborName)
          : "جار من الحي"),
      units: p.units,
      joinedAt: p.joinedAt ?? p.createdAt ?? new Date().toISOString(),
    })),
    statusLogs:
      parsed.statusLogs.length > 0
        ? parsed.statusLogs
        : [
            {
              id: `log-${parsed.id}-open`,
              status: "OPEN",
              note: "تم فتح جمعية الحي من عرض مورّد موثّق قانونياً",
              createdAt: "2026-12-01T10:00:00.000Z",
            },
          ],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMissingBackendRoute(res: Response): boolean {
  const contentType = res.headers.get("content-type") ?? "";
  return res.status === 404 && !contentType.includes("application/json");
}

function extractApiErrorMessage(payload: unknown, fallback: string): string {
  if (isRecord(payload)) {
    if (typeof payload.error === "string" && payload.error.length > 0) {
      return payload.error;
    }
    if (typeof payload.message === "string" && payload.message.length > 0) {
      return payload.message;
    }
  }
  return fallback;
}

// ============================================================================
// Local Prototype Session Persistence (Active before Backend Merge)
// ============================================================================

function buildInitialPrototypeDetails(): PoolDetailViewContract[] {
  return PROTOTYPE_POOLS.map((pool) => ({
    ...pool,
    serviceId: SERVICE_ID_BY_PROTOTYPE_SLUG[pool.slug] ?? "srv-nour-battery-200ah",
    participations: [
      {
        id: `${pool.id}-p1`,
        displayName: "أبو مازن ح.",
        units: 2,
        joinedAt: "2026-12-02T14:20:00.000Z",
      },
      {
        id: `${pool.id}-p2`,
        displayName: "سامر ك.",
        units: 2,
        joinedAt: "2026-12-02T17:45:00.000Z",
      },
      {
        id: `${pool.id}-p3`,
        displayName: "هدى ع.",
        units: Math.max(1, pool.claimedUnits - 4),
        joinedAt: "2026-12-03T08:15:00.000Z",
      },
    ],
    statusLogs: [
      {
        id: `${pool.id}-log-1`,
        status: "OPEN",
        note: `فُتحت الحملة لسكان ${pool.neighborhood} بالتعاقد مع ${pool.supplierName}`,
        createdAt: "2026-12-01T11:00:00.000Z",
      },
    ],
  }));
}

const StoredPoolListSchema = z.array(PoolDetailResponseSchema);

function readPrototypePools(): PoolDetailViewContract[] {
  const defaults = buildInitialPrototypeDetails();
  if (typeof window === "undefined") {
    return defaults;
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_POOLS_KEY);
    if (raw === null) {
      return defaults;
    }
    const parsedJson: unknown = JSON.parse(raw);
    const validated = StoredPoolListSchema.safeParse(parsedJson);
    if (!validated.success) {
      return defaults;
    }
    return validated.data.map(toPoolDetailView);
  } catch {
    return defaults;
  }
}

function writePrototypePools(pools: readonly PoolDetailViewContract[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(STORAGE_POOLS_KEY, JSON.stringify(pools));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

const StoredBookingSchema = z.object({
  pickupCode: z.string(),
  neighborName: z.string(),
  maskedPhone: z.string(),
  units: z.number(),
  isPickedUp: z.boolean(),
  pickedUpAt: z.string().nullable(),
  createdAt: z.string(),
  poolSlug: z.string(),
});

function buildDefaultBookings(): Array<z.infer<typeof StoredBookingSchema>> {
  return [
    {
      pickupCode: "JW-4829",
      neighborName: "أحمد الحلبي",
      maskedPhone: "0944***123",
      units: 2,
      isPickedUp: false,
      pickedUpAt: null,
      createdAt: "2026-12-02T16:30:00.000Z",
      poolSlug: "shahba-lithium-solar-200ah",
    },
    {
      pickupCode: "JW-7310",
      neighborName: "منى الدمشقية",
      maskedPhone: "0933***890",
      units: 1,
      isPickedUp: false,
      pickedUpAt: null,
      createdAt: "2026-12-02T19:10:00.000Z",
      poolSlug: "mezzeh-heating-fuel-200l",
    },
  ];
}

function readPrototypeBookings(): Array<z.infer<typeof StoredBookingSchema>> {
  const defaults = buildDefaultBookings();
  if (typeof window === "undefined") {
    return defaults;
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_BOOKINGS_KEY);
    if (raw === null) {
      return defaults;
    }
    const parsedJson: unknown = JSON.parse(raw);
    const validated = z.array(StoredBookingSchema).safeParse(parsedJson);
    return validated.success ? validated.data : defaults;
  } catch {
    return defaults;
  }
}

function savePrototypeBooking(
  booking: z.infer<typeof StoredBookingSchema>
): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const existing = readPrototypeBookings().filter(
      (b) => b.pickupCode !== booking.pickupCode
    );
    window.sessionStorage.setItem(
      STORAGE_BOOKINGS_KEY,
      JSON.stringify([booking, ...existing])
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function generatePickupCode(existingCodes: readonly string[]): string {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const candidate = `JW-${num}`;
    if (!existingCodes.includes(candidate)) {
      return candidate;
    }
  }
  return "JW-9042";
}

// ============================================================================
// Public API Client Functions (Live Server-First + Prototype Fallback)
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

  const res = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!isMissingBackendRoute(res)) {
    const payload: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        extractApiErrorMessage(payload, "تعذّر تحميل جمعيات الأحياء حالياً")
      );
    }
    const rawArray = Array.isArray(payload)
      ? payload
      : isRecord(payload) && Array.isArray(payload.pools)
        ? payload.pools
        : isRecord(payload) && Array.isArray(payload.data)
          ? payload.data
          : null;

    if (rawArray !== null) {
      const parsedList = z.array(PoolSummaryResponseSchema).safeParse(rawArray);
      if (parsedList.success) {
        return parsedList.data.map(toPoolSummaryCard);
      }
    }
  }

  // Fallback to prototype session pools when backend route is not mounted yet
  const pools = readPrototypePools();
  return pools.filter((pool) => {
    const matchesCity =
      validatedFilters.city === undefined ||
      validatedFilters.city.length === 0 ||
      validatedFilters.city === "الكل" ||
      pool.city === validatedFilters.city;

    const matchesNeighborhood =
      validatedFilters.neighborhood === undefined ||
      validatedFilters.neighborhood.length === 0 ||
      buildNormalizedLocationKey(pool.city, pool.neighborhood).includes(
        buildNormalizedLocationKey("", validatedFilters.neighborhood).replace(
          /^::/,
          ""
        )
      ) ||
      pool.neighborhood.includes(validatedFilters.neighborhood);

    const matchesCategory =
      validatedFilters.category === undefined ||
      validatedFilters.category.length === 0 ||
      validatedFilters.category === "ALL" ||
      pool.category === validatedFilters.category;

    const q = validatedFilters.q ?? "";
    const matchesQ =
      q.length === 0 ||
      pool.title.includes(q) ||
      pool.neighborhood.includes(q) ||
      pool.city.includes(q) ||
      pool.supplierName.includes(q);

    return matchesCity && matchesNeighborhood && matchesCategory && matchesQ;
  });
}

export async function fetchPoolDetailBySlug(
  slug: string
): Promise<PoolDetailViewContract | null> {
  const cleanSlug = slug.trim();
  if (cleanSlug.length === 0) {
    return null;
  }

  const res = await fetch(`/api/pools/${encodeURIComponent(cleanSlug)}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!isMissingBackendRoute(res)) {
    if (res.status === 404) {
      return null;
    }
    const payload: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        extractApiErrorMessage(payload, "تعذّر تحميل تفاصيل الجمعية حالياً")
      );
    }
    const candidate =
      isRecord(payload) && isRecord(payload.pool) ? payload.pool : payload;
    const parsed = PoolDetailResponseSchema.safeParse(candidate);
    if (parsed.success) {
      return toPoolDetailView(parsed.data);
    }
  }

  const localPools = readPrototypePools();
  return localPools.find((p) => p.slug === cleanSlug) ?? null;
}

export async function submitJoinPool(
  slug: string,
  rawInput: JoinPoolInput
): Promise<JoinPoolResult> {
  const parsedInput = JoinPoolInputSchema.parse(rawInput);

  const res = await fetch(`/api/pools/${encodeURIComponent(slug.trim())}/join`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(parsedInput),
  });

  if (!isMissingBackendRoute(res)) {
    const payload: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        extractApiErrorMessage(
          payload,
          res.status === 409
            ? "لم يعد هناك عدد كافٍ من المقاعد المتاحة في هذه الجمعية"
            : "تعذّر إتمام الانضمام للحملة، يرجى المحاولة مرة أخرى"
        )
      );
    }

    if (isRecord(payload)) {
      const poolRaw = isRecord(payload.pool) ? payload.pool : null;
      const partRaw = isRecord(payload.participation)
        ? payload.participation
        : isRecord(payload.receipt)
          ? payload.receipt
          : payload;

      const updatedPool =
        poolRaw !== null && PoolDetailResponseSchema.safeParse(poolRaw).success
          ? toPoolDetailView(PoolDetailResponseSchema.parse(poolRaw))
          : await fetchPoolDetailBySlug(slug);

      if (updatedPool !== null) {
        const pickupCode =
          typeof partRaw.pickupCode === "string"
            ? partRaw.pickupCode
            : "JW-4829";
        const maskedPhone =
          typeof partRaw.maskedPhone === "string"
            ? partRaw.maskedPhone
            : maskSyrianPhone(parsedInput.phone);

        return {
          pool: updatedPool,
          receipt: {
            pickupCode,
            neighborName: parsedInput.neighborName,
            maskedPhone,
            units: parsedInput.units,
            poolSlug: updatedPool.slug,
            poolTitle: updatedPool.title,
            unitLabel: updatedPool.unitLabel,
            city: updatedPool.city,
            neighborhood: updatedPool.neighborhood,
            pickupPoint: updatedPool.pickupPoint,
            supplierName: updatedPool.supplierName,
            activePriceCents: updatedPool.pricing.activePriceCents,
            basePriceCents: updatedPool.basePriceCents,
            totalSavedByNeighborhoodCents:
              updatedPool.pricing.totalNeighborhoodSavedCents,
            poolStatus: updatedPool.status,
            isPickedUp: false,
            pickedUpAt: null,
            createdAt: new Date().toISOString(),
          },
        };
      }
    }
  }

  // Prototype atomic simulation before backend merge
  const pools = readPrototypePools();
  const targetIndex = pools.findIndex((p) => p.slug === slug.trim());
  const target = pools[targetIndex];
  if (target === undefined) {
    throw new Error("هذه الجمعية غير موجودة");
  }
  if (target.status !== "OPEN") {
    throw new Error("هذه الجمعية مغلقة ولا تستقبل حجوزات جديدة");
  }
  if (target.claimedUnits + parsedInput.units > target.maxUnits) {
    throw new Error(
      `المتبقي في الجمعية ${target.maxUnits - target.claimedUnits} حصة فقط`
    );
  }

  const nextClaimed = target.claimedUnits + parsedInput.units;
  const nextStatus: PoolStatus =
    nextClaimed >= target.maxUnits ? "LOCKED" : "OPEN";
  const nextPricing = calculatePoolPricing(
    target.basePriceCents,
    target.tiers,
    nextClaimed
  );
  const nowIso = new Date().toISOString();

  const nextLogs: PoolStatusLogView[] =
    nextStatus === "LOCKED"
      ? [
          ...target.statusLogs,
          {
            id: `${target.id}-log-locked`,
            status: "LOCKED",
            note: "اكتمل العدد الأقصى للجيران وتم تثبيت أقل سعر جملة للجميع",
            createdAt: nowIso,
          },
        ]
      : target.statusLogs;

  const updatedPool: PoolDetailViewContract = {
    ...target,
    claimedUnits: nextClaimed,
    status: nextStatus,
    pricing: nextPricing,
    participations: [
      {
        id: `${target.id}-p-${Date.now()}`,
        displayName: abbreviateArabicName(parsedInput.neighborName),
        units: parsedInput.units,
        joinedAt: nowIso,
      },
      ...target.participations,
    ],
    statusLogs: nextLogs,
  };

  const nextPools = [...pools];
  nextPools[targetIndex] = updatedPool;
  writePrototypePools(nextPools);

  const existingBookings = readPrototypeBookings();
  const pickupCode = generatePickupCode(
    existingBookings.map((b) => b.pickupCode)
  );
  const maskedPhone = maskSyrianPhone(parsedInput.phone);

  savePrototypeBooking({
    pickupCode,
    neighborName: parsedInput.neighborName,
    maskedPhone,
    units: parsedInput.units,
    isPickedUp: false,
    pickedUpAt: null,
    createdAt: nowIso,
    poolSlug: updatedPool.slug,
  });

  return {
    pool: updatedPool,
    receipt: {
      pickupCode,
      neighborName: parsedInput.neighborName,
      maskedPhone,
      units: parsedInput.units,
      poolSlug: updatedPool.slug,
      poolTitle: updatedPool.title,
      unitLabel: updatedPool.unitLabel,
      city: updatedPool.city,
      neighborhood: updatedPool.neighborhood,
      pickupPoint: updatedPool.pickupPoint,
      supplierName: updatedPool.supplierName,
      activePriceCents: updatedPool.pricing.activePriceCents,
      basePriceCents: updatedPool.basePriceCents,
      totalSavedByNeighborhoodCents:
        updatedPool.pricing.totalNeighborhoodSavedCents,
      poolStatus: updatedPool.status,
      isPickedUp: false,
      pickedUpAt: null,
      createdAt: nowIso,
    },
  };
}

const SupplierServiceResponseSchema = z.object({
  id: z.string(),
  supplierId: z.string().optional().default(""),
  title: z.string(),
  description: z.string(),
  category: PoolCategorySchema,
  unitLabel: z.string(),
  imageUrl: z.string(),
  basePriceCents: z.number(),
  maxUnits: z.number(),
  isActive: z.boolean().optional().default(true),
  tiers: z.array(PriceTierResponseSchema),
});

const SupplierResponseSchema = z.object({
  id: z.string(),
  companyName: z.string(),
  bio: z.string().optional().default(""),
  citiesCovered: z.array(z.string()),
  verificationStatus: z
    .enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"])
    .optional()
    .default("APPROVED"),
  verifiedAt: z.string().optional().nullable(),
  verifiedDocsSummary: z.string().optional(),
  legalDocuments: z
    .array(z.object({ title: z.string().optional() }))
    .optional(),
  services: z.array(SupplierServiceResponseSchema),
});

export async function fetchVerifiedSuppliers(): Promise<VerifiedSupplierView[]> {
  const res = await fetch("/api/suppliers", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!isMissingBackendRoute(res)) {
    const payload: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        extractApiErrorMessage(payload, "تعذّر تحميل قائمة المورّدين الموثّقين")
      );
    }

    const rawArray = Array.isArray(payload)
      ? payload
      : isRecord(payload) && Array.isArray(payload.suppliers)
        ? payload.suppliers
        : isRecord(payload) && Array.isArray(payload.data)
          ? payload.data
          : null;

    if (rawArray !== null) {
      const parsed = z.array(SupplierResponseSchema).safeParse(rawArray);
      if (parsed.success) {
        // Strict CLAUDE.md Rule 1: Only APPROVED suppliers and active services
        return parsed.data
          .filter((s) => s.verificationStatus === "APPROVED")
          .map((s) => ({
            id: s.id,
            companyName: s.companyName,
            bio:
              s.bio.length > 0
                ? s.bio
                : "مورّد معتمد قانونياً لدى منصة جِوار لتوريد طلبات الأحياء بسعر الجملة.",
            citiesCovered: s.citiesCovered,
            verificationStatus: "APPROVED",
            verifiedAt: s.verifiedAt ?? "2026-11-01T10:00:00.000Z",
            verifiedDocsSummary:
              s.verifiedDocsSummary ??
              (s.legalDocuments !== undefined && s.legalDocuments.length > 0
                ? `تم فحص وتوثيق ${s.legalDocuments.length} مستندات قانونية رسمية`
                : "سجل تجاري ورخصة مزاولة مفحوصة من الإدارة"),
            services: s.services
              .filter((srv) => srv.isActive)
              .map((srv) => ({
                id: srv.id,
                supplierId: srv.supplierId.length > 0 ? srv.supplierId : s.id,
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
    }
  }

  return [...PROTOTYPE_SUPPLIERS];
}

export async function checkNeighborhoodDuplicatePool(rawQuery: {
  city: string;
  neighborhood: string;
  serviceId: string;
}): Promise<DuplicatePoolCheckResult> {
  const parsed = CheckDuplicateQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return {
      hasActivePool: false,
      matchKind: "NONE",
      message: null,
      existingPool: null,
    };
  }

  const params = new URLSearchParams({
    city: parsed.data.city,
    neighborhood: parsed.data.neighborhood,
    serviceId: parsed.data.serviceId,
  });

  const res = await fetch(`/api/pools/check-duplicate?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!isMissingBackendRoute(res)) {
    const payload: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        extractApiErrorMessage(payload, "تعذّر التحقق من جمعيات الحي الحالية")
      );
    }

    if (isRecord(payload)) {
      const rawExisting = isRecord(payload.existingPool)
        ? payload.existingPool
        : isRecord(payload.pool)
          ? payload.pool
          : null;

      if (rawExisting !== null) {
        const parsedPool = PoolSummaryResponseSchema.safeParse(rawExisting);
        if (parsedPool.success) {
          const existingPool = toPoolSummaryCard(parsedPool.data);
          const matchKind =
            payload.matchKind === "SAME_CATEGORY" ||
            payload.exactServiceMatch === false
              ? "SAME_CATEGORY"
              : "EXACT_SERVICE";
          return {
            hasActivePool: true,
            matchKind,
            message:
              typeof payload.message === "string"
                ? payload.message
                : "يوجد جمعية مفتوحة حالياً في حيك ولا يزال متاحاً الانضمام إليها!",
            existingPool,
          };
        }
      }

      return {
        hasActivePool: false,
        matchKind: "NONE",
        message: null,
        existingPool: null,
      };
    }
  }

  // Prototype Same-Neighborhood Guard using normalizeArabicLocation
  const targetLocationKey = buildNormalizedLocationKey(
    parsed.data.city,
    parsed.data.neighborhood
  );
  const allServices = PROTOTYPE_SUPPLIERS.flatMap((s) => s.services);
  const selectedService = allServices.find(
    (srv) => srv.id === parsed.data.serviceId
  );

  const now = Date.now();
  const activePoolsInSameNeighborhood = readPrototypePools().filter((pool) => {
    const poolKey = buildNormalizedLocationKey(pool.city, pool.neighborhood);
    const notExpired = new Date(pool.expiresAt).getTime() > now;
    return (
      poolKey === targetLocationKey &&
      pool.status === "OPEN" &&
      pool.claimedUnits < pool.maxUnits &&
      notExpired
    );
  });

  const exactMatch = activePoolsInSameNeighborhood.find(
    (pool) => pool.serviceId === parsed.data.serviceId
  );
  if (exactMatch !== undefined) {
    return {
      hasActivePool: true,
      matchKind: "EXACT_SERVICE",
      message:
        "يوجد جمعية مفتوحة حالياً في حيك لنفس هذا العرض ولا يزال متاحاً الانضمام إليها! انضم لجيرانك لتخفيض السعر أسرع بدلاً من فتح جمعية جديدة.",
      existingPool: exactMatch,
    };
  }

  if (selectedService !== undefined) {
    const categoryMatch = activePoolsInSameNeighborhood.find(
      (pool) => pool.category === selectedService.category
    );
    if (categoryMatch !== undefined) {
      return {
        hasActivePool: true,
        matchKind: "SAME_CATEGORY",
        message:
          "يوجد جمعية مفتوحة حالياً في حيك ضمن نفس الفئة وفيها مقاعد شاغرة! ننصح بالانضمام لجيرانك لتوحيد القوة الشرائية وتخفيض السعر أسرع.",
        existingPool: categoryMatch,
      };
    }
  }

  return {
    hasActivePool: false,
    matchKind: "NONE",
    message: null,
    existingPool: null,
  };
}

export async function submitCreatePool(
  rawInput: CreatePoolInput
): Promise<CreatePoolResult> {
  const parsed = CreatePoolInputSchema.parse(rawInput);

  const res = await fetch("/api/pools", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(parsed),
  });

  if (!isMissingBackendRoute(res)) {
    const payload: unknown = await res.json().catch(() => null);

    if (res.status === 409 && isRecord(payload)) {
      const rawExisting = isRecord(payload.existingPool)
        ? payload.existingPool
        : null;
      if (rawExisting !== null) {
        const parsedExisting = PoolSummaryResponseSchema.safeParse(rawExisting);
        if (parsedExisting.success) {
          return {
            ok: false,
            reason: "DUPLICATE_NEIGHBORHOOD_POOL",
            message: extractApiErrorMessage(
              payload,
              "يوجد جمعية مفتوحة حالياً في حيك ولا يزال متاحاً الانضمام إليها!"
            ),
            existingPool: toPoolSummaryCard(parsedExisting.data),
          };
        }
      }
    }

    if (!res.ok) {
      throw new Error(
        extractApiErrorMessage(payload, "تعذّر إنشاء الجمعية، يرجى التحقق من البيانات")
      );
    }

    const candidate =
      isRecord(payload) && isRecord(payload.pool) ? payload.pool : payload;
    const parsedCreated = PoolSummaryResponseSchema.safeParse(candidate);
    if (parsedCreated.success) {
      return {
        ok: true,
        pool: toPoolSummaryCard(parsedCreated.data),
      };
    }
  }

  // Prototype server-equivalent validation before backend merge
  const dupCheck = await checkNeighborhoodDuplicatePool({
    city: parsed.city,
    neighborhood: parsed.neighborhood,
    serviceId: parsed.serviceId,
  });

  if (
    dupCheck.hasActivePool &&
    dupCheck.existingPool !== null &&
    (dupCheck.matchKind === "EXACT_SERVICE" ||
      parsed.confirmDistinctService !== true)
  ) {
    return {
      ok: false,
      reason: "DUPLICATE_NEIGHBORHOOD_POOL",
      message:
        dupCheck.message ??
        "يوجد جمعية مفتوحة حالياً في حيك ولا يزال متاحاً الانضمام إليها!",
      existingPool: dupCheck.existingPool,
    };
  }

  const suppliers = await fetchVerifiedSuppliers();
  const service = suppliers
    .flatMap((s) => s.services)
    .find((srv) => srv.id === parsed.serviceId);

  if (service === undefined) {
    throw new Error("لا يمكن فتح جمعية إلا من خدمة مورّد موثّق قانونياً");
  }

  const slug = `pool-${Date.now().toString(36)}`;
  const expiresAt = new Date(
    Date.now() + 5 * 24 * 60 * 60 * 1000
  ).toISOString();
  const nowIso = new Date().toISOString();

  const newPoolDetail: PoolDetailViewContract = {
    id: `id-${slug}`,
    slug,
    serviceId: service.id,
    title: service.title,
    description: service.description,
    category: service.category,
    unitLabel: service.unitLabel,
    city: parsed.city,
    neighborhood: parsed.neighborhood,
    pickupPoint: parsed.pickupPoint,
    supplierId: service.supplierId,
    supplierName: service.supplierName,
    supplierVerified: true,
    imageUrl: service.imageUrl,
    basePriceCents: service.basePriceCents,
    maxUnits: service.maxUnits,
    claimedUnits: 0,
    status: "OPEN",
    expiresAt,
    tiers: service.tiers,
    pricing: calculatePoolPricing(service.basePriceCents, service.tiers, 0),
    participations: [],
    statusLogs: [
      {
        id: `log-${slug}-open`,
        status: "OPEN",
        note: `تم فتح جمعية جديدة في ${parsed.city} · ${parsed.neighborhood}`,
        createdAt: nowIso,
      },
    ],
  };

  const existingPools = readPrototypePools();
  writePrototypePools([newPoolDetail, ...existingPools]);

  return {
    ok: true,
    pool: newPoolDetail,
  };
}

const TrackResponseSchema = z.object({
  pickupCode: z.string(),
  neighborName: z.string(),
  maskedPhone: z.string(),
  units: z.number(),
  isPickedUp: z.boolean(),
  pickedUpAt: z.string().nullable().optional().default(null),
  createdAt: z.string(),
  pool: PoolDetailResponseSchema,
});

export async function fetchTrackingByPickupCode(
  rawCode: string
): Promise<TrackBookingViewContract | null> {
  const parsedCode = PickupCodeQuerySchema.parse({ code: rawCode });

  const res = await fetch(
    `/api/track/${encodeURIComponent(parsedCode.code)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    }
  );

  if (!isMissingBackendRoute(res)) {
    if (res.status === 404) {
      return null;
    }
    const payload: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        extractApiErrorMessage(payload, "تعذّر جلب بيانات كود الاستلام حالياً")
      );
    }

    const candidate =
      isRecord(payload) && isRecord(payload.tracking)
        ? payload.tracking
        : isRecord(payload) && isRecord(payload.data)
          ? payload.data
          : payload;

    const parsedTrack = TrackResponseSchema.safeParse(candidate);
    if (parsedTrack.success) {
      const poolDetail = toPoolDetailView(parsedTrack.data.pool);
      return {
        pickupCode: parsedTrack.data.pickupCode,
        neighborName: parsedTrack.data.neighborName,
        maskedPhone: parsedTrack.data.maskedPhone,
        units: parsedTrack.data.units,
        isPickedUp: parsedTrack.data.isPickedUp,
        pickedUpAt: parsedTrack.data.pickedUpAt,
        createdAt: parsedTrack.data.createdAt,
        poolSlug: poolDetail.slug,
        poolTitle: poolDetail.title,
        unitLabel: poolDetail.unitLabel,
        category: poolDetail.category,
        city: poolDetail.city,
        neighborhood: poolDetail.neighborhood,
        pickupPoint: poolDetail.pickupPoint,
        supplierName: poolDetail.supplierName,
        supplierVerified: poolDetail.supplierVerified,
        status: poolDetail.status,
        claimedUnits: poolDetail.claimedUnits,
        maxUnits: poolDetail.maxUnits,
        expiresAt: poolDetail.expiresAt,
        pricing: poolDetail.pricing,
        statusLogs: poolDetail.statusLogs,
      };
    }
  }

  // Prototype lookup before backend merge
  const bookings = readPrototypeBookings();
  const booking = bookings.find((b) => b.pickupCode === parsedCode.code);
  if (booking === undefined) {
    return null;
  }

  const pools = readPrototypePools();
  const pool =
    pools.find((p) => p.slug === booking.poolSlug) ?? pools[0];
  if (pool === undefined) {
    return null;
  }

  return {
    pickupCode: booking.pickupCode,
    neighborName: booking.neighborName,
    maskedPhone: booking.maskedPhone,
    units: booking.units,
    isPickedUp: booking.isPickedUp,
    pickedUpAt: booking.pickedUpAt,
    createdAt: booking.createdAt,
    poolSlug: pool.slug,
    poolTitle: pool.title,
    unitLabel: pool.unitLabel,
    category: pool.category,
    city: pool.city,
    neighborhood: pool.neighborhood,
    pickupPoint: pool.pickupPoint,
    supplierName: pool.supplierName,
    supplierVerified: pool.supplierVerified,
    status: pool.status,
    claimedUnits: pool.claimedUnits,
    maxUnits: pool.maxUnits,
    expiresAt: pool.expiresAt,
    pricing: pool.pricing,
    statusLogs: pool.statusLogs,
  };
}
