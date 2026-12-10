import type { Prisma, PoolStatus } from "@prisma/client";

/**
 * Read-time pool status.
 *
 * An OPEN pool whose deadline has passed is reported as EXPIRED without writing to the DB, so
 * GET handlers never mutate state. The stored status is persisted to EXPIRED only by mutating
 * paths (join, admin status change) via `expireStalePools()`.
 */
export function effectivePoolStatus(
  status: PoolStatus,
  expiresAt: Date,
  now: Date = new Date()
): PoolStatus {
  if (status === "OPEN" && expiresAt.getTime() <= now.getTime()) return "EXPIRED";
  return status;
}

/** Prisma filter matching pools whose EFFECTIVE status equals `status`. */
export function poolStatusWhere(
  status: PoolStatus,
  now: Date = new Date()
): Prisma.PoolWhereInput {
  if (status === "OPEN") return { status: "OPEN", expiresAt: { gt: now } };
  if (status === "EXPIRED") {
    return { OR: [{ status: "EXPIRED" }, { status: "OPEN", expiresAt: { lte: now } }] };
  }
  return { status };
}
