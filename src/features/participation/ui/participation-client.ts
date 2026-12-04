import { ApiClientError, apiGet, apiPost } from "@/lib/api-client";
import { toPoolDetailView } from "@/features/pools/schemas";
import {
  JoinPoolInputSchema,
  JoinResponseSchema,
  MyOrdersPayloadSchema,
  type JoinPoolInput,
  type JoinPoolResult,
  type MyOrdersPayload,
} from "../schemas";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function describeJoinError(err: ApiClientError): string {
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

  try {
    const data = await apiPost(
      `/api/v1/pools/${encodeURIComponent(slug.trim())}/participations`,
      parsedInput,
      JoinResponseSchema
    );
    const pool = toPoolDetailView(data.pool);
    const participation = data.participation;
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
  } catch (err: unknown) {
    if (err instanceof ApiClientError) {
      if (err.code === "INVALID_RESPONSE_SHAPE") {
        throw new Error("لم يصلنا كود الاستلام من الخادم، يرجى التحقق من حجزك لاحقاً");
      }
      throw new Error(describeJoinError(err));
    }
    throw err;
  }
}

export async function fetchMyOrders(): Promise<MyOrdersPayload> {
  return apiGet("/api/v1/me/orders", MyOrdersPayloadSchema, {
    cache: "no-store",
  });
}
