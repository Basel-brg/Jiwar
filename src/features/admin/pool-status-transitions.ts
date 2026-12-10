import type { PoolStatusValue } from "./types";

/**
 * Pure admin pool status transition graph (no framework imports, unit-tested).
 *
 *   OPEN     -> LOCKED, EXPIRED
 *   LOCKED   -> OPEN (only while capacity remains AND the deadline is in the future), SHIPPING, EXPIRED
 *   SHIPPING -> DELIVERED
 *   EXPIRED  -> OPEN (only while the deadline is in the future)
 *   DELIVERED -> (terminal)
 */
export const POOL_STATUS_GRAPH: Readonly<Record<PoolStatusValue, readonly PoolStatusValue[]>> = {
  OPEN: ["LOCKED", "EXPIRED"],
  LOCKED: ["OPEN", "SHIPPING", "EXPIRED"],
  SHIPPING: ["DELIVERED"],
  DELIVERED: [],
  EXPIRED: ["OPEN"],
};

export interface TransitionSubject {
  status: PoolStatusValue;
  claimedUnits: number;
  maxUnits: number;
  expiresAt: Date;
}

export type TransitionVerdict =
  | { ok: true }
  | { ok: false; code: "SAME_STATUS" | "INVALID_TRANSITION"; message: string };

export function evaluatePoolTransition(
  pool: TransitionSubject,
  toStatus: PoolStatusValue,
  now: Date = new Date()
): TransitionVerdict {
  if (pool.status === toStatus) {
    return { ok: false, code: "SAME_STATUS", message: "الجمعية في هذه الحالة أصلاً" };
  }
  if (!POOL_STATUS_GRAPH[pool.status].includes(toStatus)) {
    return {
      ok: false,
      code: "INVALID_TRANSITION",
      message: "لا يمكن الانتقال من الحالة الحالية إلى الحالة المطلوبة",
    };
  }
  const deadlinePassed = pool.expiresAt.getTime() <= now.getTime();
  if (toStatus === "OPEN" && deadlinePassed) {
    return {
      ok: false,
      code: "INVALID_TRANSITION",
      message: "لا يمكن إعادة فتح جمعية انتهت مهلتها، مدّد تاريخ الانتهاء أولاً",
    };
  }
  if (pool.status === "LOCKED" && toStatus === "OPEN" && pool.claimedUnits >= pool.maxUnits) {
    return {
      ok: false,
      code: "INVALID_TRANSITION",
      message: "لا يمكن إعادة فتح جمعية اكتمل عدد وحداتها",
    };
  }
  return { ok: true };
}

/** Next statuses the admin UI may offer for the given pool (graph + guard conditions). */
export function getAllowedNextStatuses(
  pool: TransitionSubject,
  now: Date = new Date()
): PoolStatusValue[] {
  return POOL_STATUS_GRAPH[pool.status].filter(
    (to) => evaluatePoolTransition(pool, to, now).ok
  );
}
