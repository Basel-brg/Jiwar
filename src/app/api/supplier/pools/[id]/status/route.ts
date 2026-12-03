import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { poolStatusSchema } from "@/modules/supplier/portal/schemas";
import { handleRouteError, jsonError, readJson, validationError } from "@/modules/supplier/portal/server/http";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, ctx: Ctx): Promise<Response> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const { id } = await ctx.params;
    const body = await readJson(req);
    if (!body.ok) return jsonError("INVALID_JSON", 400);
    const parsed = poolStatusSchema.safeParse(body.data);
    if (!parsed.success) return validationError(parsed.error);
    const { toStatus, note } = parsed.data;

    const pool = await prisma.pool.findFirst({
      where: { id, supplierId: session.supplierId },
      select: { status: true },
    });
    if (pool === null) return jsonError("NOT_FOUND", 404);

    const allowed =
      (pool.status === "LOCKED" && toStatus === "SHIPPING") ||
      (pool.status === "SHIPPING" && toStatus === "DELIVERED");
    if (!allowed) return jsonError("INVALID_TRANSITION", 409);

    const fromStatus = pool.status;
    const ok = await prisma.$transaction(async (tx) => {
      // Guard on the previous status so concurrent requests cannot double-advance.
      const res = await tx.pool.updateMany({
        where: { id, supplierId: session.supplierId, status: fromStatus },
        data: { status: toStatus },
      });
      if (res.count === 0) return false;
      await tx.poolStatusLog.create({
        data: {
          poolId: id,
          fromStatus,
          toStatus,
          note: note !== undefined && note.length > 0 ? note : "تحديث من المورّد",
          actorRole: "SUPPLIER",
        },
      });
      return true;
    });
    if (!ok) return jsonError("INVALID_TRANSITION", 409);
    return Response.json({ id, status: toStatus });
  } catch (e) {
    return handleRouteError(e, "PATCH pool status");
  }
}
