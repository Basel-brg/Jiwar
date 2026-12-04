import "server-only";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/features/auth/server/session";
import type { AccountOverview, ChangePasswordInput, UpdateProfileInput } from "@/modules/account/schemas";

const RECENT_CREATED_POOLS = 5;

/** Everything the /account page needs, scoped strictly to the signed-in user. */
export async function getAccountOverview(userId: string): Promise<AccountOverview | null> {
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
        where: { userId, isPickedUp: false, pool: { status: { in: ["OPEN", "LOCKED", "SHIPPING"] } } },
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

  if (user === null) return null;

  return {
    profile: {
      email: user.email,
      displayName: user.displayName,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
      hasPassword: user.passwordHash !== null,
      providers: [...new Set(user.authIdentities.map((i) => i.provider))],
    },
    stats: { joinedPools, activeJoins, pickedUp, createdPools: createdPoolsCount },
    createdPools: createdPools.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() })),
  };
}

export async function updateAccountProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<{ displayName: string | null; phone: string | null }> {
  return prisma.accountUser.update({
    where: { id: userId },
    data: { displayName: input.displayName, phone: input.phone.length > 0 ? input.phone : null },
    select: { displayName: true, phone: true },
  });
}

export type ChangePasswordResult = "OK" | "NO_PASSWORD" | "WRONG_PASSWORD";

export async function changeAccountPassword(
  userId: string,
  input: ChangePasswordInput
): Promise<ChangePasswordResult> {
  const user = await prisma.accountUser.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
  if (user === null || user.passwordHash === null) return "NO_PASSWORD";

  const ok = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!ok) return "WRONG_PASSWORD";

  const passwordHash = await hashPassword(input.newPassword);
  await prisma.accountUser.update({ where: { id: userId }, data: { passwordHash } });
  return "OK";
}
