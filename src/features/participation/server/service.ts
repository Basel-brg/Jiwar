import "server-only";
import type { SessionUser } from "@/features/auth/server/session";
import { ApiError, isPrismaCode } from "@/lib/http";
import { generatePickupCode, maskPhone } from "@/lib/pickup-code";
import { calculatePoolPricing } from "@/lib/pricing";
import { effectivePoolStatus } from "@/lib/pool-status";
import { expireStalePools, getPoolDetailBySlug } from "@/features/pools/server/service";
import type { JoinPoolResultContract } from "@/types/contracts";
import type { MyOrdersPayload } from "../schemas";
import {
  createParticipationRecord,
  findPoolCapacity,
  findPoolForJoin,
  findUserOrdersData,
  incrementClaimedUnitsIfOpen,
  isPickupCodeTaken,
  lockPoolIfFull,
  runJoinPoolTransaction,
} from "./repository";

export interface JoinPoolServiceInput {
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

export async function joinPool(
  slug: string,
  input: JoinPoolServiceInput
): Promise<JoinPoolResultContract> {
  let participation: CreatedParticipation;

  await expireStalePools();

  try {
    participation = await runJoinPoolTransaction(async (tx) => {
      const pool = await findPoolForJoin(tx, slug);
      if (pool === null) {
        throw new ApiError(404, "POOL_NOT_FOUND", "هذه الجمعية غير موجودة");
      }
      if (pool.status === "EXPIRED") {
        throw new ApiError(409, "POOL_EXPIRED", "انتهت مهلة الانضمام لهذه الجمعية");
      }
      if (pool.status !== "OPEN") {
        throw new ApiError(409, "POOL_CLOSED", "أُغلق باب الانضمام لهذه الجمعية");
      }
      if (pool.supplier.verificationStatus !== "APPROVED") {
        throw new ApiError(
          409,
          "SUPPLIER_NOT_APPROVED",
          "مورّد هذه الجمعية غير معتمد حالياً، لا يمكن الانضمام إليها"
        );
      }
      if (pool.expiresAt.getTime() <= Date.now()) {
        throw new ApiError(409, "POOL_EXPIRED", "انتهت مهلة الانضمام لهذه الجمعية");
      }

      const updatedCount = await incrementClaimedUnitsIfOpen(
        tx,
        pool.id,
        pool.maxUnits,
        input.units
      );
      if (updatedCount === 0) {
        const latest = await findPoolCapacity(tx, pool.id);
        const remainingUnits =
          latest === null ? 0 : Math.max(0, latest.maxUnits - latest.claimedUnits);
        throw new ApiError(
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
        if (!(await isPickupCodeTaken(tx, candidate))) {
          pickupCode = candidate;
          break;
        }
      }
      if (pickupCode === null) {
        throw new ApiError(409, "CONCURRENT_UPDATE", "تعذر توليد كود استلام، يرجى إعادة المحاولة", {
          details: { retryable: true },
        });
      }

      const created = await createParticipationRecord(tx, {
        poolId: pool.id,
        userId: input.userId ?? null,
        neighborName: input.neighborName,
        phone: input.phone,
        units: input.units,
        pickupCode,
      });

      await lockPoolIfFull(tx, pool.id);
      return created;
    });
  } catch (err: unknown) {
    if (isPrismaCode(err, "P2002")) {
      throw new ApiError(409, "CONCURRENT_UPDATE", "حدث تعارض لحظي، يرجى إعادة المحاولة", {
        details: { retryable: true },
      });
    }
    throw err;
  }

  const detail = await getPoolDetailBySlug(slug);
  if (detail === null) {
    throw new ApiError(404, "POOL_NOT_FOUND", "هذه الجمعية غير موجودة");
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

export async function getMyOrders(session: SessionUser): Promise<MyOrdersPayload> {
  const { participations, createdPools } = await findUserOrdersData(session.userId);

  return {
    user: {
      userId: session.userId,
      email: session.email,
      displayName: session.displayName,
      phone: session.phone,
      role: session.role,
    },
    participations: participations.map((item) => {
      const pricing = calculatePoolPricing(
        item.pool.basePriceCents,
        item.pool.tiers,
        item.pool.claimedUnits
      );
      return {
        id: item.id,
        neighborName: item.neighborName,
        units: item.units,
        pickupCode: item.pickupCode,
        isPickedUp: item.isPickedUp,
        pickedUpAt: item.pickedUpAt ? item.pickedUpAt.toISOString() : null,
        createdAt: item.createdAt.toISOString(),
        unitPriceCents: pricing.activePriceCents,
        totalPriceCents: pricing.activePriceCents * item.units,
        pool: {
          id: item.pool.id,
          slug: item.pool.slug,
          title: item.pool.title,
          category: item.pool.category,
          unitLabel: item.pool.unitLabel,
          city: item.pool.city,
          neighborhood: item.pool.neighborhood,
          pickupPoint: item.pool.pickupPoint,
          pickupWindow: item.pool.pickupWindow,
          imageUrl: item.pool.imageUrl,
          maxUnits: item.pool.maxUnits,
          claimedUnits: item.pool.claimedUnits,
          status: effectivePoolStatus(item.pool.status, item.pool.expiresAt),
          expiresAt: item.pool.expiresAt.toISOString(),
          supplierName: item.pool.supplier.companyName,
          statusLogs: item.pool.statusLogs.map((log) => ({
            id: log.id,
            fromStatus: log.fromStatus,
            toStatus: log.toStatus,
            note: log.note,
            createdAt: log.createdAt.toISOString(),
          })),
        },
      };
    }),
    createdPools: createdPools.map((pool) => {
      const pricing = calculatePoolPricing(
        pool.basePriceCents,
        pool.tiers,
        pool.claimedUnits
      );
      return {
        id: pool.id,
        slug: pool.slug,
        title: pool.title,
        category: pool.category,
        unitLabel: pool.unitLabel,
        city: pool.city,
        neighborhood: pool.neighborhood,
        pickupPoint: pool.pickupPoint,
        pickupWindow: pool.pickupWindow,
        imageUrl: pool.imageUrl,
        maxUnits: pool.maxUnits,
        claimedUnits: pool.claimedUnits,
        status: effectivePoolStatus(pool.status, pool.expiresAt),
        expiresAt: pool.expiresAt.toISOString(),
        createdAt: pool.createdAt.toISOString(),
        supplierName: pool.supplier.companyName,
        activePriceCents: pricing.activePriceCents,
        statusLogs: pool.statusLogs.map((log) => ({
          id: log.id,
          fromStatus: log.fromStatus,
          toStatus: log.toStatus,
          note: log.note,
          createdAt: log.createdAt.toISOString(),
        })),
      };
    }),
  };
}
