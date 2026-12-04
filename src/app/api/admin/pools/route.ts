import { requireAuth } from "@/features/auth/server/session";
import { handleError, parseBody, parseQuery } from "@/modules/admin/server/http";
import { createPoolBodySchema, poolListQuerySchema } from "@/modules/admin/schemas";
import { createPool, listPools } from "@/modules/admin/server/pools";

export async function GET(req: Request): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const q = parseQuery(req, poolListQuerySchema);
    if (!q.ok) return q.response;
    const pools = await listPools(q.data);
    return Response.json({ pools });
  } catch (e) {
    return handleError("pools.list", e);
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const body = await parseBody(req, createPoolBodySchema);
    if (!body.ok) return body.response;
    const pool = await createPool(body.data);
    return Response.json({ pool }, { status: 201 });
  } catch (e) {
    return handleError("pools.create", e);
  }
}
