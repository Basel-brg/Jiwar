import "server-only";
import { prisma } from "@/lib/prisma";

export async function findParticipationByPickupCode(pickupCode: string) {
  return prisma.participation.findUnique({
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
}
