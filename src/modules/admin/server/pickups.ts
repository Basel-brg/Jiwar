import "server-only";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/modules/admin/server/http";
import { toParticipationView } from "@/modules/admin/server/pools";
import type { PickupLookupResult } from "@/modules/admin/types";

export async function lookupPickup(code: string): Promise<PickupLookupResult | null> {
  const p = await prisma.participation.findUnique({
    where: { pickupCode: code },
    select: {
      id: true,
      neighborName: true,
      phone: true,
      units: true,
      pickupCode: true,
      isPickedUp: true,
      pickedUpAt: true,
      createdAt: true,
      pool: {
        select: {
          id: true,
          title: true,
          city: true,
          neighborhood: true,
          pickupPoint: true,
          status: true,
        },
      },
    },
  });
  if (p === null) return null;
  return { participation: toParticipationView(p), pool: p.pool };
}

export async function confirmPickup(code: string): Promise<PickupLookupResult> {
  await prisma.$transaction(async (tx) => {
    const p = await tx.participation.findUnique({
      where: { pickupCode: code },
      select: { id: true, isPickedUp: true },
    });
    if (p === null) throw new HttpError(404, "CODE_NOT_FOUND");
    if (p.isPickedUp) throw new HttpError(409, "ALREADY_PICKED_UP");
    const res = await tx.participation.updateMany({
      where: { id: p.id, isPickedUp: false },
      data: { isPickedUp: true, pickedUpAt: new Date() },
    });
    if (res.count === 0) throw new HttpError(409, "ALREADY_PICKED_UP");
  });
  const result = await lookupPickup(code);
  if (result === null) throw new HttpError(404, "CODE_NOT_FOUND");
  return result;
}

export async function cancelParticipation(id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const p = await tx.participation.findUnique({
      where: { id },
      select: {
        id: true,
        units: true,
        isPickedUp: true,
        neighborName: true,
        pool: { select: { id: true, status: true, claimedUnits: true, maxUnits: true } },
      },
    });
    if (p === null) throw new HttpError(404, "NOT_FOUND");
    if (p.isPickedUp) throw new HttpError(409, "ALREADY_PICKED_UP");

    await tx.participation.delete({ where: { id }, select: { id: true } });
    // Atomic decrement: never write back a stale claimedUnits read (concurrent joins).
    const updated = await tx.pool.update({
      where: { id: p.pool.id },
      data: { claimedUnits: { decrement: p.units } },
      select: { claimedUnits: true, maxUnits: true, status: true },
    });
    const reopen = updated.status === "LOCKED" && updated.claimedUnits < updated.maxUnits;
    if (reopen) {
      await tx.pool.update({ where: { id: p.pool.id }, data: { status: "OPEN" }, select: { id: true } });
    }
    if (reopen) {
      await tx.poolStatusLog.create({
        data: {
          poolId: p.pool.id,
          fromStatus: "LOCKED",
          toStatus: "OPEN",
          note: `أُعيد فتح الجمعية بعد إلغاء مشاركة (${p.neighborName}) من قِبل الإدارة`,
          actorRole: "ADMIN",
        },
        select: { id: true },
      });
    }
  });
}
