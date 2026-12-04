import { requireAuth } from "@/features/auth/server/session";
import { handleError, parseBody } from "@/modules/admin/server/http";
import { tiersBodySchema } from "@/modules/admin/schemas";
import { replaceTiers } from "@/modules/admin/server/pools";

export async function PUT(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await ctx.params;
    const body = await parseBody(req, tiersBodySchema);
    if (!body.ok) return body.response;
    await replaceTiers(id, body.data.tiers);
    return Response.json({ tiers: body.data.tiers });
  } catch (e) {
    return handleError("pools.tiers", e);
  }
}
