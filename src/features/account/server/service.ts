import "server-only";
import { hashPassword, verifyPassword } from "@/features/auth/server/session";
import { ApiError } from "@/lib/http";
import type {
  AccountOverview,
  ChangePasswordInput,
  UpdateProfileInput,
} from "../schemas";
import {
  findAccountOverviewData,
  findAccountPasswordHash,
  updateAccountPasswordHash,
  updateAccountProfileRecord,
} from "./repository";

/** Everything the /account page needs, scoped strictly to the signed-in user. */
export async function getAccountOverview(userId: string): Promise<AccountOverview> {
  const { user, joinedPools, activeJoins, pickedUp, createdPoolsCount, createdPools } =
    await findAccountOverviewData(userId);

  if (user === null) {
    throw new ApiError(401, "UNAUTHENTICATED", "انتهت الجلسة، سجّل الدخول من جديد");
  }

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
  return updateAccountProfileRecord(
    userId,
    input.displayName,
    input.phone.length > 0 ? input.phone : null
  );
}

export async function changeAccountPassword(
  userId: string,
  input: ChangePasswordInput
): Promise<void> {
  const user = await findAccountPasswordHash(userId);
  if (user === null || user.passwordHash === null) {
    throw new ApiError(
      409,
      "NO_PASSWORD",
      "حسابك مرتبط بتسجيل الدخول عبر Google، لا توجد كلمة مرور لتغييرها."
    );
  }

  const ok = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!ok) {
    throw new ApiError(422, "WRONG_PASSWORD", "كلمة المرور الحالية غير صحيحة", {
      details: { currentPassword: ["كلمة المرور الحالية غير صحيحة"] },
    });
  }

  const passwordHash = await hashPassword(input.newPassword);
  await updateAccountPasswordHash(userId, passwordHash);
}
