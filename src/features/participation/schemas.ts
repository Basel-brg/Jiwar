import { z } from "zod";
import {
  PoolCategorySchema,
  PoolDetailResponseSchema,
  PoolStatusSchema,
  type PoolDetailViewContract,
} from "@/features/pools/schemas";
import type { PoolStatus } from "@/types/contracts";

export const joinPoolParamsSchema = z
  .object({ slug: z.string().trim().min(1).max(120) })
  .strict();

export const joinPoolBodySchema = z
  .object({
    neighborName: z.string().trim().min(2).max(60),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]+/g, ""))
      .pipe(z.string().regex(/^09\d{8}$/, "رقم الهاتف يجب أن يكون سورياً بصيغة 09XXXXXXXX")),
    units: z.number().int().min(1).max(20),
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

export const JoinResponseSchema = z.object({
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

export const OrderStatusLogSchema = z.object({
  id: z.string(),
  fromStatus: PoolStatusSchema.nullable(),
  toStatus: PoolStatusSchema,
  note: z.string(),
  createdAt: z.string(),
});

export const OrderPoolInfoSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  category: PoolCategorySchema,
  unitLabel: z.string(),
  city: z.string(),
  neighborhood: z.string(),
  pickupPoint: z.string(),
  pickupWindow: z.string().nullable(),
  imageUrl: z.string(),
  maxUnits: z.number(),
  claimedUnits: z.number(),
  status: PoolStatusSchema,
  expiresAt: z.string(),
  supplierName: z.string(),
  statusLogs: z.array(OrderStatusLogSchema),
});

export const UserParticipationOrderSchema = z.object({
  id: z.string(),
  neighborName: z.string(),
  units: z.number(),
  pickupCode: z.string(),
  isPickedUp: z.boolean(),
  pickedUpAt: z.string().nullable(),
  createdAt: z.string(),
  unitPriceCents: z.number(),
  totalPriceCents: z.number(),
  pool: OrderPoolInfoSchema,
});

export const CreatedPoolOrderSchema = OrderPoolInfoSchema.extend({
  createdAt: z.string(),
  activePriceCents: z.number(),
});

export const MyOrdersPayloadSchema = z.object({
  user: z.object({
    userId: z.string(),
    email: z.string(),
    displayName: z.string().nullable(),
    phone: z.string().nullable(),
    role: z.enum(["USER", "SUPPLIER", "ADMIN"]),
  }),
  participations: z.array(UserParticipationOrderSchema),
  createdPools: z.array(CreatedPoolOrderSchema),
});

export type MyOrdersPayload = z.infer<typeof MyOrdersPayloadSchema>;
