import "server-only";
import { prisma } from "@/lib/prisma";

export async function findSessionAccountUserById(userId: string) {
  return prisma.accountUser.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      displayName: true,
      phone: true,
      role: true,
      sessionVersion: true,
      supplier: {
        select: { id: true, verificationStatus: true, contactName: true, phone: true },
      },
    },
  });
}

export async function findAccountUserByEmailWithPassword(email: string) {
  return prisma.accountUser.findUnique({
    where: { email },
    select: { id: true, role: true, passwordHash: true },
  });
}

export async function findAccountUserIdByEmail(email: string) {
  return prisma.accountUser.findUnique({
    where: { email },
    select: { id: true },
  });
}

export async function createNeighborUser(data: {
  email: string;
  passwordHash: string;
  displayName: string;
  phone: string;
}) {
  return prisma.accountUser.create({
    data: {
      email: data.email,
      passwordHash: data.passwordHash,
      displayName: data.displayName,
      phone: data.phone,
      role: "USER",
    },
    select: { id: true, role: true },
  });
}

export async function findAuthIdentityWithUser(
  provider: string,
  externalSubject: string
) {
  return prisma.authIdentity.findUnique({
    where: {
      provider_externalSubject: {
        provider,
        externalSubject,
      },
    },
    select: {
      user: { select: { id: true, role: true } },
    },
  });
}

export async function createFirebaseUserWithIdentityTransaction(data: {
  email: string;
  displayName: string;
  phone: string | null;
  provider: string;
  externalSubject: string;
}) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.accountUser.create({
      data: {
        email: data.email,
        passwordHash: null,
        displayName: data.displayName,
        phone: data.phone,
        role: "USER",
      },
      select: { id: true, role: true },
    });
    await tx.authIdentity.create({
      data: {
        userId: user.id,
        provider: data.provider,
        externalSubject: data.externalSubject,
      },
    });
    return user;
  });
}

export async function findSupplierCompanyName(supplierId: string) {
  return prisma.supplier.findUnique({
    where: { id: supplierId },
    select: { companyName: true },
  });
}

export async function findSessionVersionByUserId(userId: string) {
  return prisma.accountUser.findUnique({
    where: { id: userId },
    select: { sessionVersion: true },
  });
}

/** Invalidates every previously issued session token for the user. */
export async function incrementSessionVersion(userId: string): Promise<void> {
  await prisma.accountUser.update({
    where: { id: userId },
    data: { sessionVersion: { increment: 1 } },
    select: { id: true },
  });
}
