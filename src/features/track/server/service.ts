import "server-only";
import { ApiError } from "@/lib/http";
import { isValidPickupCode, maskPhone, normalizePickupCode } from "@/lib/pickup-code";
import { calculatePoolPricing } from "@/lib/pricing";
import type { TrackLookupContract } from "@/types/contracts";
import { effectivePoolStatus } from "@/lib/pool-status";
import { findParticipationByPickupCode } from "./repository";

export async function lookupTrackByPickupCode(
  rawCode: string
): Promise<TrackLookupContract> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawCode);
  } catch {
    throw new ApiError(400, "INVALID_PICKUP_CODE", "رمز الاستلام غير صالح");
  }

  const code = normalizePickupCode(decoded);
  if (!isValidPickupCode(code)) {
    throw new ApiError(
      400,
      "INVALID_PICKUP_CODE",
      "رمز الاستلام غير صالح، الصيغة الصحيحة JW-K7M2X9QA"
    );
  }

  const row = await findParticipationByPickupCode(code);
  if (row === null) {
    throw new ApiError(404, "PICKUP_CODE_NOT_FOUND", "لم نجد طلباً بهذا الرمز");
  }

  const { pool } = row;
  const pricing = calculatePoolPricing(
    pool.basePriceCents,
    pool.tiers,
    pool.claimedUnits
  );
  const unitPrice = pricing.activePriceCents;

  return {
    pickupCode: row.pickupCode,
    neighborName: row.neighborName,
    maskedPhone: maskPhone(row.phone),
    units: row.units,
    isPickedUp: row.isPickedUp,
    pickedUpAt: row.pickedUpAt !== null ? row.pickedUpAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    unitPriceCents: unitPrice,
    totalAmountCents: row.units * unitPrice,
    totalSavedByNeighborCents:
      row.units * Math.max(0, pool.basePriceCents - unitPrice),
    pool: {
      id: pool.id,
      slug: pool.slug,
      title: pool.title,
      category: pool.category,
      unitLabel: pool.unitLabel,
      city: pool.city,
      neighborhood: pool.neighborhood,
      pickupPoint: pool.pickupPoint,
      supplierName: pool.supplier.companyName,
      supplierVerified: pool.supplier.verificationStatus === "APPROVED",
      status: effectivePoolStatus(pool.status, pool.expiresAt),
      claimedUnits: pool.claimedUnits,
      maxUnits: pool.maxUnits,
      basePriceCents: pool.basePriceCents,
      expiresAt: pool.expiresAt.toISOString(),
      pricing,
      statusLogs: pool.statusLogs.map((l) => ({
        id: l.id,
        fromStatus: l.fromStatus,
        toStatus: l.toStatus,
        note: l.note,
        actorRole: l.actorRole,
        createdAt: l.createdAt.toISOString(),
      })),
    },
  };
}
