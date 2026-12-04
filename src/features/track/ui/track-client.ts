import { ApiClientError, apiGet } from "@/lib/api-client";
import { toStatusLogView } from "@/features/pools/schemas";
import {
  PickupCodeQuerySchema,
  TrackResponseSchema,
  type TrackBookingViewContract,
} from "../schemas";

export async function fetchTrackingByPickupCode(
  rawCode: string
): Promise<TrackBookingViewContract | null> {
  const parsedCode = PickupCodeQuerySchema.parse({ code: rawCode });

  try {
    const t = await apiGet(
      `/api/v1/track/${encodeURIComponent(parsedCode.code)}`,
      TrackResponseSchema,
      { cache: "no-store" }
    );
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
  } catch (err: unknown) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    throw err;
  }
}
