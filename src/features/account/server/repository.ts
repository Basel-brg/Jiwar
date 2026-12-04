import "server-only";
import { prisma } from "@/lib/prisma";

const RECENT_CREATED_POOLS = 5;

export async function findAccountOverviewData(userId: string) {
  const [user, joinedPools, activeJoins, pickedUp, createdPoolsCount, createdPools] =
    await Promise.all([
      prisma.accountUser.findUnique({
        where: { id: userId },
        select: {
          email: true,
          displayName: true,
          phone: true,
          role: true,
          createdAt: true,
          passwordHash: true,
          authIdentities: { select: { provider: true } },
        },
      }),
      prisma.participation.count({ where: { userId } }),
      prisma.participation.count({
        where: {
          userId,
          isPickedUp: false,
          pool: { status: { in: ["OPEN", "LOCKED", "SHIPPING"] } },
        },
      }),
      prisma.participation.count({ where: { userId, isPickedUp: true } }),
      prisma.pool.count({ where: { creatorId: userId } }),
      prisma.pool.findMany({
        where: { creatorId: userId },
        orderBy: { createdAt: "desc" },
        take: RECENT_CREATED_POOLS,
        select: {
          id: true,
          slug: true,
          title: true,
          city: true,
          neighborhood: true,
          status: true,
          claimedUnits: true,
          maxUnits: true,
          createdAt: true,
        },
      }),
    ]);

  return { user, joinedPools, activeJoins, pickedUp, createdPoolsCount, createdPools };
}

export async function updateAccountProfileRecord(
  userId: string,
  displayName: string,
  phone: string | null
): Promise<{ displayName: string | null; phone: string | null }> {
  return prisma.accountUser.update({
    where: { id: userId },
    data: { displayName, phone },
    select: { displayName: true, phone: true },
  });
}

export async function findAccountPasswordHash(userId: string) {
  return prisma.accountUser.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
}

export async function updateAccountPasswordHash(
  userId: string,
  passwordHash: string
): Promise<void> {
  // Bumping sessionVersion revokes every previously issued session token for this user.
  await prisma.accountUser.update({
    where: { id: userId },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });
}
