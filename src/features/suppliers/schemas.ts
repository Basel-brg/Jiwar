import { pickupCodeSchema } from "@/lib/pickup-code-format";
import { z } from "zod";
import { base64MatchesMime } from "@/lib/file-signature";
import {
  PoolCategorySchema,
  PoolStatusSchema,
  PriceTierResponseSchema,
} from "@/features/pools/schemas";
import type {
  PoolCategory,
  PriceTierContract,
  SupplierVerificationStatus,
} from "@/types/contracts";

// ============================================================================
// Registration & Document Schemas
// ============================================================================

export const ALLOWED_DOC_MIME = ["application/pdf", "image/jpeg", "image/png"] as const;
export type AllowedDocMime = (typeof ALLOWED_DOC_MIME)[number];

export const MAX_DOC_BYTES = 2 * 1024 * 1024;

export const SUPPLIER_CITIES = [
  "دمشق",
  "حلب",
  "حمص",
  "حماة",
  "اللاذقية",
  "طرطوس",
  "درعا",
  "السويداء",
  "دير الزور",
  "الرقة",
  "الحسكة",
  "إدلب",
  "القنيطرة",
  "ريف دمشق",
] as const;

export const DOC_TYPES = ["COMMERCIAL_REGISTRY", "OPERATING_LICENSE", "TAX_ID"] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  COMMERCIAL_REGISTRY: "السجل التجاري",
  OPERATING_LICENSE: "رخصة مزاولة المهنة",
  TAX_ID: "الرقم الضريبي",
};

const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

/** Decoded byte length computed from the base64 text itself (never trust a client-sent size). */
export function base64DecodedBytes(base64: string): number {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

/** Splits a data URL into its mime + base64 payload; null when malformed. */
export function parseDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  const match = /^data:([^;,]+);base64,(.*)$/s.exec(dataUrl);
  if (match === null) return null;
  const mime = match[1];
  const base64 = match[2];
  if (mime === undefined || base64 === undefined) return null;
  return { mime, base64 };
}

export const legalDocumentInputSchema = z
  .object({
    docType: z.enum(DOC_TYPES),
    title: z.string().trim().min(2, "عنوان المستند قصير جداً").max(120, "عنوان المستند طويل جداً"),
    fileDataUrl: z.string().min(32, "الملف مفقود").max(3_000_000, "حجم الملف يتجاوز الحد المسموح"),
    mimeType: z.enum(ALLOWED_DOC_MIME, { message: "نوع الملف غير مسموح (PDF أو JPG أو PNG فقط)" }),
    fileSizeBytes: z.number().int().positive().max(MAX_DOC_BYTES, "حجم الملف يتجاوز 2 ميغابايت"),
  })
  .strict()
  .superRefine((doc, ctx) => {
    const parsed = parseDataUrl(doc.fileDataUrl);
    if (parsed === null || parsed.mime !== doc.mimeType) {
      ctx.addIssue({ code: "custom", path: ["fileDataUrl"], message: "صيغة الملف لا تطابق نوعه المعلن" });
      return;
    }
    if (!BASE64_RE.test(parsed.base64) || parsed.base64.length % 4 !== 0) {
      ctx.addIssue({ code: "custom", path: ["fileDataUrl"], message: "محتوى الملف غير صالح" });
      return;
    }
    if (base64DecodedBytes(parsed.base64) > MAX_DOC_BYTES) {
      ctx.addIssue({ code: "custom", path: ["fileDataUrl"], message: "حجم الملف يتجاوز 2 ميغابايت" });
      return;
    }
    // Declared MIME must match the real file signature (blocks renamed/forged uploads).
    if (!base64MatchesMime(parsed.base64, doc.mimeType)) {
      ctx.addIssue({ code: "custom", path: ["fileDataUrl"], message: "محتوى الملف لا يطابق نوعه المعلن (PDF أو JPG أو PNG حقيقي فقط)" });
    }
  });

export type LegalDocumentInput = z.infer<typeof legalDocumentInputSchema>;

export const registerSupplierSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صالح").max(160),
    password: z.string().min(10, "كلمة المرور 10 أحرف على الأقل").max(128, "كلمة المرور طويلة جداً"),
    companyName: z.string().trim().min(2, "اسم المنشأة قصير جداً").max(120),
    contactName: z.string().trim().min(2, "اسم المسؤول قصير جداً").max(120),
    phone: z.string().trim().regex(/^09\d{8}$/, "رقم الهاتف يجب أن يكون بصيغة 09XXXXXXXX"),
    citiesCovered: z.array(z.enum(SUPPLIER_CITIES)).min(1, "اختر مدينة واحدة على الأقل").max(10, "10 مدن كحد أقصى"),
    bio: z.string().trim().min(20, "اكتب نبذة لا تقل عن 20 حرفاً").max(800, "النبذة طويلة جداً"),
    documents: z.array(legalDocumentInputSchema).min(1, "ارفع السجل التجاري على الأقل").max(3),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!value.documents.some((d) => d.docType === "COMMERCIAL_REGISTRY")) {
      ctx.addIssue({ code: "custom", path: ["documents"], message: "السجل التجاري مطلوب" });
    }
    const types = new Set(value.documents.map((d) => d.docType));
    if (types.size !== value.documents.length) {
      ctx.addIssue({ code: "custom", path: ["documents"], message: "لا يمكن رفع نفس نوع المستند مرتين" });
    }
    if (new Set(value.citiesCovered).size !== value.citiesCovered.length) {
      ctx.addIssue({ code: "custom", path: ["citiesCovered"], message: "مدن مكررة" });
    }
  });

export type RegisterSupplierInput = z.infer<typeof registerSupplierSchema>;

export const registerSupplierResponseSchema = z.object({
  redirectTo: z.string(),
});

// ============================================================================
// Public Suppliers Directory Schemas
// ============================================================================

export const listSuppliersQuerySchema = z
  .object({
    city: z.string().trim().max(80).optional(),
    category: PoolCategorySchema.optional(),
  })
  .strict();

export const SupplierServiceResponseSchema = z.object({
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

export const SupplierResponseSchema = z.object({
  id: z.string(),
  companyName: z.string(),
  bio: z.string(),
  citiesCovered: z.array(z.string()),
  verifiedAt: z.string().nullable(),
  services: z.array(SupplierServiceResponseSchema),
});

export const SuppliersListResponseSchema = z.object({
  suppliers: z.array(SupplierResponseSchema),
});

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

// ============================================================================
// Supplier Portal Schemas
// ============================================================================

export const CATEGORY_VALUES = ["SOLAR", "FUEL", "GROCERIES", "UNIVERSITY"] as const;
export const POOL_STATUS_VALUES = ["OPEN", "LOCKED", "SHIPPING", "DELIVERED", "EXPIRED"] as const;

export const PORTAL_CATEGORY_LABELS: Record<(typeof CATEGORY_VALUES)[number], string> = {
  SOLAR: "طاقة شمسية",
  FUEL: "تدفئة ومازوت",
  GROCERIES: "مونة البيت",
  UNIVERSITY: "مستلزمات جامعية",
};

export const PORTAL_POOL_STATUS_LABELS: Record<(typeof POOL_STATUS_VALUES)[number], string> = {
  OPEN: "مفتوحة",
  LOCKED: "مكتملة وبانتظار الشحن",
  SHIPPING: "قيد الشحن",
  DELIVERED: "تم التسليم",
  EXPIRED: "منتهية دون اكتمال",
};

export const MAX_TIERS = 6;

const tierInputSchema = z
  .object({
    minUnits: z.number().int().min(1).max(1_000_000),
    priceCents: z.number().int().min(1).max(100_000_000),
  })
  .strict();

export type TierInput = z.infer<typeof tierInputSchema>;

const serviceFieldsSchema = z
  .object({
    title: z.string().trim().min(3, "العنوان قصير جداً").max(120),
    description: z.string().trim().min(10, "الوصف قصير جداً").max(1000),
    category: z.enum(CATEGORY_VALUES),
    unitLabel: z.string().trim().min(1, "أدخل وحدة القياس").max(30),
    imageUrl: z
      .string()
      .trim()
      .url("رابط الصورة غير صالح")
      .max(500)
      .refine((v) => v.startsWith("https://"), "يجب أن يبدأ الرابط بـ https://"),
    basePriceCents: z.number().int().min(1).max(100_000_000),
    maxUnits: z.number().int().min(1).max(1_000_000),
    isActive: z.boolean(),
    tiers: z.array(tierInputSchema).min(1, "أضف شريحة واحدة على الأقل").max(MAX_TIERS),
  })
  .strict();

type ServiceFields = z.infer<typeof serviceFieldsSchema>;

function refineService(data: ServiceFields, ctx: z.RefinementCtx): void {
  let prevMin = 0;
  let prevPrice = Number.POSITIVE_INFINITY;
  data.tiers.forEach((tier, index) => {
    if (tier.minUnits <= prevMin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tiers", index, "minUnits"],
        message: "الكميات يجب أن تتصاعد بشكل صارم",
      });
    }
    if (tier.priceCents >= prevPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tiers", index, "priceCents"],
        message: "السعر يجب أن ينخفض مع كل شريحة",
      });
    }
    if (tier.priceCents >= data.basePriceCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tiers", index, "priceCents"],
        message: "سعر الشريحة يجب أن يكون أقل من السعر الأساسي",
      });
    }
    if (tier.minUnits > data.maxUnits) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tiers", index, "minUnits"],
        message: "الكمية تتجاوز الحد الأقصى للوحدات",
      });
    }
    prevMin = tier.minUnits;
    prevPrice = tier.priceCents;
  });
}

export const serviceCreateSchema = serviceFieldsSchema
  .extend({ isActive: z.boolean().optional() })
  .strict()
  .superRefine((data, ctx) => refineService({ ...data, isActive: data.isActive ?? true }, ctx));

export const serviceFullSchema = serviceFieldsSchema.superRefine(refineService);

export const servicePatchSchema = serviceFieldsSchema
  .partial()
  .strict()
  .refine((d) => Object.keys(d).length > 0, "لا توجد حقول للتحديث");

export const poolStatusSchema = z
  .object({
    toStatus: z.enum(["SHIPPING", "DELIVERED"]),
    note: z.string().trim().max(300).optional(),
  })
  .strict();

export const pickupConfirmSchema = z
  .object({
    pickupCode: pickupCodeSchema,
  })
  .strict();

export const idParamSchema = z.object({ id: z.string().trim().min(1).max(64) }).strict();

export const serviceViewSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.enum(CATEGORY_VALUES),
  unitLabel: z.string(),
  imageUrl: z.string(),
  basePriceCents: z.number(),
  maxUnits: z.number(),
  isActive: z.boolean(),
  createdAt: z.string(),
  tiers: z.array(z.object({ id: z.string(), minUnits: z.number(), priceCents: z.number() })),
});
export type ServiceView = z.infer<typeof serviceViewSchema>;

export const poolViewSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  status: PoolStatusSchema,
  city: z.string(),
  neighborhood: z.string(),
  pickupPoint: z.string(),
  unitLabel: z.string(),
  claimedUnits: z.number(),
  maxUnits: z.number(),
  basePriceCents: z.number(),
  activePriceCents: z.number(),
  discountPercent: z.number(),
  expiresAt: z.string(),
  participantsCount: z.number(),
  pickedUpCount: z.number(),
});
export type PoolView = z.infer<typeof poolViewSchema>;

export const participantViewSchema = z.object({
  id: z.string(),
  neighborName: z.string(),
  maskedPhone: z.string(),
  units: z.number(),
  pickupCode: z.string(),
  isPickedUp: z.boolean(),
  pickedUpAt: z.string().nullable(),
});
export type ParticipantView = z.infer<typeof participantViewSchema>;

export const servicesResponseSchema = z.object({ services: z.array(serviceViewSchema) });
export const serviceResponseSchema = z.object({ service: serviceViewSchema });
export const poolsResponseSchema = z.object({ pools: z.array(poolViewSchema) });
export const participantsResponseSchema = z.object({ participants: z.array(participantViewSchema) });
export const pickupResponseSchema = z.object({
  participation: z.object({
    id: z.string(),
    poolId: z.string(),
    neighborName: z.string(),
    units: z.number(),
    pickedUpAt: z.string(),
  }),
});
export const poolStatusUpdateResponseSchema = z.object({
  id: z.string(),
  status: PoolStatusSchema,
});
export const documentUploadResponseSchema = z.object({
  document: z.object({ id: z.string() }),
});
