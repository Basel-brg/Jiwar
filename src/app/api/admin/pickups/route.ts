import { requireAuth } from "@/features/auth/server/session";
import { handleError, jsonError, parseQuery } from "@/modules/admin/server/http";
import { pickupLookupQuerySchema } from "@/modules/admin/schemas";
import { lookupPickup } from "@/modules/admin/server/pickups";

export async function GET(req: Request): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const q = parseQuery(req, pickupLookupQuerySchema);
    if (!q.ok) return q.response;
    const result = await lookupPickup(q.data.code);
    if (result === null) return jsonError(404, "CODE_NOT_FOUND");
    return Response.json(result);
  } catch (e) {
    return handleError("pickups.lookup", e);
  }
}
