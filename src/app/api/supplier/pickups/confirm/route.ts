import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pickupConfirmSchema } from "@/modules/supplier/portal/schemas";
import { handleRouteError, jsonError, readJson, validationError } from "@/modules/supplier/portal/server/http";

export async function POST(req: Request): Promise<Response> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const body = await readJson(req);
    if (!body.ok) return jsonError("INVALID_JSON", 400);
    const parsed = pickupConfirmSchema.safeParse(body.data);
    if (!parsed.success) return validationError(parsed.error);
    const { pickupCode } = parsed.data;

    const found = await prisma.participation.findFirst({
      where: { pickupCode, pool: { supplierId: session.supplierId } },
      select: { id: true, poolId: true, neighborName: true, units: true, isPickedUp: true, pool: { select: { status: true } } },
    });
    if (found === null) return jsonError("NOT_FOUND", 404);
    if (found.isPickedUp) return jsonError("ALREADY_PICKED_UP", 409);
    if (found.pool.status !== "SHIPPING" && found.pool.status !== "DELIVERED") {
      return jsonError("POOL_NOT_READY", 409);
    }

    const pickedUpAt = new Date();
    const res = await prisma.participation.updateMany({
      where: { id: found.id, isPickedUp: false, pool: { supplierId: session.supplierId } },
      data: { isPickedUp: true, pickedUpAt },
    });
    if (res.count === 0) return jsonError("ALREADY_PICKED_UP", 409);

    return Response.json({
      participation: {
        id: found.id,
        poolId: found.poolId,
        neighborName: found.neighborName,
        units: found.units,
        pickedUpAt: pickedUpAt.toISOString(),
      },
    });
  } catch (e) {
    return handleRouteError(e, "POST pickup confirm");
  }
}
