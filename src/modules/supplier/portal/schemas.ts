import { z } from "zod";

export const CATEGORY_VALUES = ["SOLAR", "FUEL", "GROCERIES", "UNIVERSITY"] as const;
export const POOL_STATUS_VALUES = ["OPEN", "LOCKED", "SHIPPING", "DELIVERED"] as const;

export const CATEGORY_LABELS: Record<(typeof CATEGORY_VALUES)[number], string> = {
  SOLAR: "طاقة شمسية",
  FUEL: "تدفئة ومازوت",
  GROCERIES: "مونة البيت",
  UNIVERSITY: "مستلزمات جامعية",
};

export const POOL_STATUS_LABELS: Record<(typeof POOL_STATUS_VALUES)[number], string> = {
  OPEN: "مفتوحة",
  LOCKED: "مكتملة وبانتظار الشحن",
  SHIPPING: "قيد الشحن",
  DELIVERED: "تم التسليم",
};

export const MAX_TIERS = 6;

// ---------- Request schemas (shared by client validation and API routes) ----------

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

/** Full validation of the merged (existing + patch) service state. */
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
    pickupCode: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(z.string().regex(/^JW-[A-Z0-9]{4,6}$/, "صيغة الكود غير صحيحة (JW-XXXX)")),
  })
  .strict();

// ---------- Response schemas (client-side runtime validation) ----------

const poolStatusEnum = z.enum(POOL_STATUS_VALUES);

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
  status: poolStatusEnum,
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
export const apiErrorSchema = z.object({
  error: z.string(),
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
});

export const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: "انتهت الجلسة، سجّل الدخول من جديد.",
  FORBIDDEN_ROLE: "لا تملك صلاحية لهذا الإجراء.",
  SUPPLIER_NOT_APPROVED: "حسابك غير موثّق بعد.",
  VALIDATION_ERROR: "تحقق من الحقول المُدخلة.",
  NOT_FOUND: "العنصر غير موجود.",
  INVALID_TRANSITION: "لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية.",
  ALREADY_PICKED_UP: "تم تأكيد استلام هذا الكود مسبقاً.",
  POOL_NOT_READY: "الجمعية لم تُشحن بعد، لا يمكن تأكيد الاستلام.",
  DOCUMENT_UPLOAD_NOT_ALLOWED: "لا يمكن رفع مستندات في حالة الحساب الحالية.",
  INTERNAL: "حدث خطأ غير متوقع، حاول مجدداً.",
};
