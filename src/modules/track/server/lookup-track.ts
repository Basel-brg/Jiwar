import "server-only";
import { prisma } from "@/lib/prisma";
import { calculatePoolPricing } from "@/lib/pricing";
import { maskPhone } from "@/lib/pickup-code";
import type { TrackLookupContract } from "@/types/contracts";

export async function lookupTrackByPickupCode(
  pickupCode: string
): Promise<TrackLookupContract | null> {
  const row = await prisma.participation.findUnique({
    where: { pickupCode },
    select: {
      pickupCode: true,
      neighborName: true,
      phone: true,
      units: true,
      isPickedUp: true,
      pickedUpAt: true,
      createdAt: true,
      pool: {
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          unitLabel: true,
          city: true,
          neighborhood: true,
          pickupPoint: true,
          status: true,
          claimedUnits: true,
          maxUnits: true,
          basePriceCents: true,
          expiresAt: true,
          supplier: { select: { companyName: true, verificationStatus: true } },
          tiers: {
            orderBy: { minUnits: "asc" },
            select: { id: true, minUnits: true, priceCents: true },
          },
          statusLogs: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              fromStatus: true,
              toStatus: true,
              note: true,
              actorRole: true,
              createdAt: true,
            },
          },
        },
      },
    },
  });

  if (row === null) {
    return null;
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
      status: pool.status,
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
