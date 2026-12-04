import { requireAuth } from "@/features/auth/server/session";
import { handleError, jsonError, parseBody } from "@/modules/admin/server/http";
import { updatePoolBodySchema } from "@/modules/admin/schemas";
import { deletePool, getPoolDetail, updatePool } from "@/modules/admin/server/pools";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await ctx.params;
    const pool = await getPoolDetail(id);
    if (pool === null) return jsonError(404, "NOT_FOUND");
    return Response.json({ pool });
  } catch (e) {
    return handleError("pools.detail", e);
  }
}

export async function PATCH(req: Request, ctx: Ctx): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await ctx.params;
    const body = await parseBody(req, updatePoolBodySchema);
    if (!body.ok) return body.response;
    await updatePool(id, body.data);
    const pool = await getPoolDetail(id);
    if (pool === null) return jsonError(404, "NOT_FOUND");
    return Response.json({ pool });
  } catch (e) {
    return handleError("pools.update", e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await ctx.params;
    await deletePool(id);
    return new Response(null, { status: 204 });
  } catch (e) {
    return handleError("pools.delete", e);
  }
}
