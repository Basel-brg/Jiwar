import { requireAuth } from "@/features/auth/server/session";
import { handleError, jsonError } from "@/modules/admin/server/http";
import { listParticipants } from "@/modules/admin/server/pools";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await ctx.params;
    const participants = await listParticipants(id);
    if (participants === null) return jsonError(404, "NOT_FOUND");
    return Response.json({ participants });
  } catch (e) {
    return handleError("pools.participants", e);
  }
}
