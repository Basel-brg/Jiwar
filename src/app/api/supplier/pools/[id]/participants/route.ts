import { requireAuth } from "@/lib/auth";
import { listPoolParticipants } from "@/modules/supplier/portal/server/queries";
import { handleRouteError, jsonError } from "@/modules/supplier/portal/server/http";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, ctx: Ctx): Promise<Response> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const { id } = await ctx.params;
    const participants = await listPoolParticipants(session.supplierId, id);
    if (participants === null) return jsonError("NOT_FOUND", 404);
    return Response.json({ participants });
  } catch (e) {
    return handleRouteError(e, "GET participants");
  }
}
