import "server-only";
import { prisma } from "@/lib/prisma";
import { calculatePoolPricing } from "@/lib/pricing";
import type { OverviewData, PoolStatusValue } from "@/modules/admin/types";

export async function getOverview(): Promise<OverviewData> {
  const [pools, approvedSuppliers, pendingSuppliers, participantAgg, eligible, pickedUp] =
    await Promise.all([
      prisma.pool.findMany({
        select: {
          status: true,
          basePriceCents: true,
          claimedUnits: true,
          tiers: { select: { id: true, minUnits: true, priceCents: true } },
        },
      }),
      prisma.supplier.count({ where: { verificationStatus: "APPROVED" } }),
      prisma.supplier.count({ where: { verificationStatus: "PENDING" } }),
      prisma.participation.aggregate({ _count: { _all: true }, _sum: { units: true } }),
      prisma.participation.count({
        where: { pool: { status: { in: ["SHIPPING", "DELIVERED"] } } },
      }),
      prisma.participation.count({
        where: { isPickedUp: true, pool: { status: { in: ["SHIPPING", "DELIVERED"] } } },
      }),
    ]);

  const poolsByStatus: Record<PoolStatusValue, number> = {
    OPEN: 0,
    LOCKED: 0,
    SHIPPING: 0,
    DELIVERED: 0,
  };
  let totalSavedCents = 0;
  for (const pool of pools) {
    poolsByStatus[pool.status] += 1;
    totalSavedCents += calculatePoolPricing(pool.basePriceCents, pool.tiers, pool.claimedUnits)
      .totalNeighborhoodSavedCents;
  }

  return {
    totalSavedCents,
    poolsByStatus,
    totalPools: pools.length,
    approvedSuppliers,
    pendingSuppliers,
    pickupRatePercent: eligible > 0 ? Math.round((pickedUp / eligible) * 100) : null,
    pickedUpCount: pickedUp,
    eligibleParticipations: eligible,
    totalParticipants: participantAgg._count._all,
    totalUnits: participantAgg._sum.units ?? 0,
  };
}
