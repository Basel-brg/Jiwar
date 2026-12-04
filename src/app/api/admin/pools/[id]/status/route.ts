import { requireAuth } from "@/features/auth/server/session";
import { handleError, parseBody } from "@/modules/admin/server/http";
import { statusBodySchema } from "@/modules/admin/schemas";
import { changePoolStatus } from "@/modules/admin/server/pools";

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await ctx.params;
    const body = await parseBody(req, statusBodySchema);
    if (!body.ok) return body.response;
    await changePoolStatus(id, body.data.toStatus, body.data.note);
    return Response.json({ id, status: body.data.toStatus });
  } catch (e) {
    return handleError("pools.status", e);
  }
}
