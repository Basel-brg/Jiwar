import { z } from "zod";
import {
  PoolCategorySchema,
  PoolStatusSchema,
  PricingResponseSchema,
  StatusLogResponseSchema,
  type PoolStatusLogView,
} from "@/features/pools/schemas";
import type { ComputedPricingSummary, PoolCategory, PoolStatus } from "@/types/contracts";

export const trackParamsSchema = z
  .object({ code: z.string().trim().min(1).max(32) })
  .strict();

export const PickupCodeQuerySchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^JW-\d{4}$/, "يرجى إدخال كود استلام صحيح بصيغة JW-XXXX"),
  })
  .strict();

export const TrackResponseSchema = z.object({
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
