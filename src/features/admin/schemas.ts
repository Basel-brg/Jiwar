import { z } from "zod";
import { DOC_TYPES } from "@/features/suppliers/schemas";

export const POOL_CATEGORIES = ["SOLAR", "FUEL", "GROCERIES", "UNIVERSITY"] as const;
export const POOL_STATUSES = ["OPEN", "LOCKED", "SHIPPING", "DELIVERED"] as const;
export const SUPPLIER_STATUSES = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;

export const poolCategorySchema = z.enum(POOL_CATEGORIES);
export const poolStatusSchema = z.enum(POOL_STATUSES);
export const supplierStatusSchema = z.enum(SUPPLIER_STATUSES);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v === undefined || v.length === 0 ? undefined : v));

export const adminIdParamSchema = z
  .object({ id: z.string().trim().min(1).max(64) })
  .strict();

// ---------- Queries ----------

export const supplierListQuerySchema = z
  .object({
    status: z.union([supplierStatusSchema, z.literal("ALL")]).optional(),
  })
  .strict();

export const poolListQuerySchema = z
  .object({
    q: optionalText(80),
    status: poolStatusSchema.optional(),
    city: optionalText(60),
  })
  .strict();

export const servicesQuerySchema = z
  .object({ active: z.literal("1").optional() })
  .strict();

export const pickupLookupQuerySchema = z
  .object({
    code: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(z.string().regex(/^JW-[A-Z0-9]{4,6}$/, "صيغة الكود غير صحيحة (JW-XXXX)")),
  })
  .strict();

// ---------- Supplier verification ----------

export const verificationBodySchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT", "SUSPEND", "REINSTATE"]),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.action === "REJECT" && (val.reason === undefined || val.reason.length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "سبب الرفض مطلوب (5 أحرف على الأقل)",
      });
    }
  });

// ---------- Pools ----------

export const tierInputSchema = z
  .object({
    minUnits: z.number().int().min(1).max(100000),
    priceCents: z.number().int().min(1).max(100000000),
  })
  .strict();

export type TierInput = z.infer<typeof tierInputSchema>;

export function validateTiers(
  tiers: readonly TierInput[],
  basePriceCents: number,
  maxUnits: number
): string | null {
  for (let i = 0; i < tiers.length; i += 1) {
    const tier = tiers[i];
    if (tier === undefined) continue;
    if (tier.priceCents >= basePriceCents) return "سعر كل شريحة يجب أن يكون أقل من السعر الأساسي";
    if (tier.minUnits > maxUnits) return "حد الشريحة يتجاوز الحد الأقصى للوحدات";
    const prev = tiers[i - 1];
    if (prev !== undefined) {
      if (tier.minUnits <= prev.minUnits) return "حدود الوحدات يجب أن تتزايد تصاعدياً";
      if (tier.priceCents >= prev.priceCents) return "الأسعار يجب أن تنخفض مع زيادة الكمية";
    }
  }
  return null;
}

export const tiersBodySchema = z
  .object({ tiers: z.array(tierInputSchema).max(8) })
  .strict();

const futureDate = z
  .string()
  .trim()
  .min(1)
  .transform((v) => new Date(v))
  .refine((d) => !Number.isNaN(d.getTime()), "تاريخ غير صالح");

const poolFields = {
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(1).max(1000),
  category: poolCategorySchema,
  unitLabel: z.string().trim().min(1).max(40),
  imageUrl: z.string().trim().min(1).max(500),
  city: z.string().trim().min(2).max(60),
  neighborhood: z.string().trim().min(2).max(80),
  pickupPoint: z.string().trim().min(2).max(160),
  basePriceCents: z.number().int().min(1).max(100000000),
  maxUnits: z.number().int().min(1).max(100000),
};

export const createPoolBodySchema = z
  .object({
    serviceId: z.string().trim().min(1).max(60),
    title: poolFields.title.optional(),
    description: poolFields.description.optional(),
    category: poolFields.category.optional(),
    unitLabel: poolFields.unitLabel.optional(),
    imageUrl: poolFields.imageUrl.optional(),
    basePriceCents: poolFields.basePriceCents.optional(),
    maxUnits: poolFields.maxUnits.optional(),
    tiers: z.array(tierInputSchema).max(8).optional(),
    city: poolFields.city,
    neighborhood: poolFields.neighborhood,
    pickupPoint: poolFields.pickupPoint,
    pickupWindow: z.string().trim().max(120).optional(),
    expiresAt: futureDate.refine((d) => d.getTime() > Date.now(), "تاريخ الانتهاء يجب أن يكون في المستقبل"),
  })
  .strict();

export const updatePoolBodySchema = z
  .object({
    title: poolFields.title,
    description: poolFields.description,
    category: poolFields.category,
    unitLabel: poolFields.unitLabel,
    imageUrl: poolFields.imageUrl,
    city: poolFields.city,
    neighborhood: poolFields.neighborhood,
    pickupPoint: poolFields.pickupPoint,
    pickupWindow: z.string().trim().max(120).nullable(),
    basePriceCents: poolFields.basePriceCents,
    maxUnits: poolFields.maxUnits,
    expiresAt: futureDate,
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, "لا توجد حقول للتعديل");

export const statusBodySchema = z
  .object({
    toStatus: poolStatusSchema,
    note: z.string().trim().min(1).max(300),
  })
  .strict();

export const confirmPickupBodySchema = z
  .object({
    pickupCode: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(z.string().regex(/^JW-[A-Z0-9]{4,6}$/)),
  })
  .strict();

// ---------- Response schemas (client-side runtime validation) ----------

const supplierListItemSchema = z.object({
  id: z.string(),
  companyName: z.string(),
  contactName: z.string(),
  phone: z.string(),
  email: z.string(),
  citiesCovered: z.array(z.string()),
  verificationStatus: supplierStatusSchema,
  rejectionReason: z.string().nullable(),
  createdAt: z.string(),
  documentsCount: z.number(),
});

const legalDocumentViewSchema = z.object({
  id: z.string(),
  docType: z.enum(DOC_TYPES),
  title: z.string(),
  mimeType: z.string(),
  fileSizeBytes: z.number(),
  uploadedAt: z.string(),
  fileDataUrl: z.string(),
});

const supplierDetailSchema = supplierListItemSchema.extend({
  bio: z.string(),
  verifiedAt: z.string().nullable(),
  documents: z.array(legalDocumentViewSchema),
});

const tierViewSchema = z.object({
  minUnits: z.number(),
  priceCents: z.number(),
});

const poolListItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  category: poolCategorySchema,
  city: z.string(),
  neighborhood: z.string(),
  supplierName: z.string(),
  status: poolStatusSchema,
  basePriceCents: z.number(),
  activePriceCents: z.number(),
  maxUnits: z.number(),
  claimedUnits: z.number(),
  expiresAt: z.string(),
});

const participationViewSchema = z.object({
  id: z.string(),
  neighborName: z.string(),
  phone: z.string(),
  units: z.number(),
  pickupCode: z.string(),
  isPickedUp: z.boolean(),
  pickedUpAt: z.string().nullable(),
  createdAt: z.string(),
});

const statusLogViewSchema = z.object({
  id: z.string(),
  fromStatus: poolStatusSchema.nullable(),
  toStatus: poolStatusSchema,
  note: z.string(),
  createdAt: z.string(),
});

const poolDetailSchema = z.object({
  id: z.string(),
  slug: z.string(),
  serviceId: z.string(),
  title: z.string(),
  description: z.string(),
  category: poolCategorySchema,
  unitLabel: z.string(),
  imageUrl: z.string(),
  city: z.string(),
  neighborhood: z.string(),
  pickupPoint: z.string(),
  pickupWindow: z.string().nullable(),
  basePriceCents: z.number(),
  maxUnits: z.number(),
  claimedUnits: z.number(),
  status: poolStatusSchema,
  expiresAt: z.string(),
  supplierName: z.string(),
  tiers: z.array(tierViewSchema),
  statusLogs: z.array(statusLogViewSchema),
  participations: z.array(participationViewSchema),
});

const serviceOptionSchema = z.object({
  id: z.string(),
  supplierName: z.string(),
  title: z.string(),
  description: z.string(),
  category: poolCategorySchema,
  unitLabel: z.string(),
  imageUrl: z.string(),
  basePriceCents: z.number(),
  maxUnits: z.number(),
  tiers: z.array(tierViewSchema),
});

export const adminSuppliersListResponseSchema = z.object({
  suppliers: z.array(supplierListItemSchema),
});
export const adminSupplierDetailResponseSchema = z.object({
  supplier: supplierDetailSchema,
});
export const adminVerificationResponseSchema = z.object({
  id: z.string(),
  verificationStatus: supplierStatusSchema,
});
export const adminPoolsListResponseSchema = z.object({
  pools: z.array(poolListItemSchema),
});
export const adminPoolDetailResponseSchema = z.object({
  pool: poolDetailSchema,
});
export const adminPoolCreatedResponseSchema = z.object({
  pool: z.object({ id: z.string(), slug: z.string() }),
});
export const adminPoolTiersResponseSchema = z.object({
  tiers: z.array(tierViewSchema),
});
export const adminPoolStatusResponseSchema = z.object({
  id: z.string(),
  status: poolStatusSchema,
});
export const adminPoolParticipantsResponseSchema = z.object({
  participants: z.array(participationViewSchema),
});
export const adminServicesResponseSchema = z.object({
  services: z.array(serviceOptionSchema),
});
export const adminPickupLookupResponseSchema = z.object({
  participation: participationViewSchema,
  pool: z.object({
    id: z.string(),
    title: z.string(),
    city: z.string(),
    neighborhood: z.string(),
    pickupPoint: z.string(),
    status: poolStatusSchema,
  }),
});
