import { requireAuth } from "@/features/auth/server/session";
import { handleError, parseBody } from "@/modules/admin/server/http";
import { confirmPickupBodySchema } from "@/modules/admin/schemas";
import { confirmPickup } from "@/modules/admin/server/pickups";

export async function POST(req: Request): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const body = await parseBody(req, confirmPickupBodySchema);
    if (!body.ok) return body.response;
    const result = await confirmPickup(body.data.pickupCode);
    return Response.json(result);
  } catch (e) {
    return handleError("pickups.confirm", e);
  }
}
