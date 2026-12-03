import "server-only";
import { prisma } from "@/lib/prisma";
import { generatePickupCode, maskPhone } from "@/lib/pickup-code";
import { ApiRouteError, isPrismaCode } from "@/modules/pools/server/http";
import { getPoolDetailBySlug } from "@/modules/pools/server/queries";
import type { JoinPoolResultContract } from "@/types/contracts";

export interface JoinPoolInput {
  neighborName: string;
  phone: string;
  units: number;
  userId?: string;
}

interface CreatedParticipation {
  id: string;
  neighborName: string;
  phone: string;
  units: number;
  pickupCode: string;
  createdAt: Date;
}

export async function joinPool(slug: string, input: JoinPoolInput): Promise<JoinPoolResultContract> {
  let participation: CreatedParticipation;

  try {
    participation = await prisma.$transaction(
      async (tx) => {
        const pool = await tx.pool.findUnique({
          where: { slug },
          select: { id: true, status: true, expiresAt: true, maxUnits: true, claimedUnits: true },
        });
        if (pool === null) {
          throw new ApiRouteError(404, "POOL_NOT_FOUND", "هذه الجمعية غير موجودة");
        }
        if (pool.status !== "OPEN") {
          throw new ApiRouteError(409, "POOL_CLOSED", "أُغلق باب الانضمام لهذه الجمعية");
        }
        if (pool.expiresAt.getTime() <= Date.now()) {
          throw new ApiRouteError(409, "POOL_EXPIRED", "انتهت مهلة الانضمام لهذه الجمعية");
        }

        // Atomic conditional increment: race-safe even without Serializable.
        const updated = await tx.pool.updateMany({
          where: {
            id: pool.id,
            status: "OPEN",
            claimedUnits: { lte: pool.maxUnits - input.units },
          },
          data: { claimedUnits: { increment: input.units } },
        });
        if (updated.count === 0) {
          const latest = await tx.pool.findUnique({
            where: { id: pool.id },
            select: { maxUnits: true, claimedUnits: true },
          });
          const remainingUnits =
            latest === null ? 0 : Math.max(0, latest.maxUnits - latest.claimedUnits);
          throw new ApiRouteError(
            409,
            "INSUFFICIENT_UNITS",
            remainingUnits > 0
              ? `الكمية المطلوبة أكبر من المتاح، المتبقي ${remainingUnits} وحدة فقط`
              : "اكتمل عدد وحدات هذه الجمعية",
            { details: { remainingUnits } }
          );
        }

        let pickupCode: string | null = null;
        for (let i = 0; i < 8; i += 1) {
          const candidate = generatePickupCode();
          const taken = await tx.participation.findUnique({
            where: { pickupCode: candidate },
            select: { id: true },
          });
          if (taken === null) {
            pickupCode = candidate;
            break;
          }
        }
        if (pickupCode === null) {
          throw new ApiRouteError(409, "CONCURRENT_UPDATE", "تعذر توليد كود استلام، يرجى إعادة المحاولة", {
            details: { retryable: true },
          });
        }

        const created = await tx.participation.create({
          data: {
            poolId: pool.id,
            userId: input.userId ?? null,
            neighborName: input.neighborName,
            phone: input.phone,
            units: input.units,
            pickupCode,
          },
          select: {
            id: true,
            neighborName: true,
            phone: true,
            units: true,
            pickupCode: true,
            createdAt: true,
          },
        });

        const fresh = await tx.pool.findUnique({
          where: { id: pool.id },
          select: { claimedUnits: true, maxUnits: true },
        });
        if (fresh !== null && fresh.claimedUnits === fresh.maxUnits) {
          const locked = await tx.pool.updateMany({
            where: { id: pool.id, status: "OPEN" },
            data: { status: "LOCKED" },
          });
          if (locked.count > 0) {
            await tx.poolStatusLog.create({
              data: {
                poolId: pool.id,
                fromStatus: "OPEN",
                toStatus: "LOCKED",
                note: "اكتمل العدد وأُغلقت الجمعية تلقائياً",
                actorRole: "SYSTEM",
              },
            });
          }
        }
        return created;
      },
      { isolationLevel: "Serializable" }
    );
  } catch (err: unknown) {
    if (isPrismaCode(err, "P2002")) {
      throw new ApiRouteError(409, "CONCURRENT_UPDATE", "حدث تعارض لحظي، يرجى إعادة المحاولة", {
        details: { retryable: true },
      });
    }
    throw err;
  }

  const detail = await getPoolDetailBySlug(slug);
  if (detail === null) {
    throw new ApiRouteError(404, "POOL_NOT_FOUND", "هذه الجمعية غير موجودة");
  }
  return {
    participation: {
      id: participation.id,
      neighborName: participation.neighborName,
      maskedPhone: maskPhone(participation.phone),
      units: participation.units,
      pickupCode: participation.pickupCode,
      createdAt: participation.createdAt.toISOString(),
    },
    pool: detail,
  };
}
