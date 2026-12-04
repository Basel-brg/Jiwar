import { requireAuth } from "@/features/auth/server/session";
import { handleError, parseQuery } from "@/modules/admin/server/http";
import { servicesQuerySchema } from "@/modules/admin/schemas";
import { listActiveServices } from "@/modules/admin/server/pools";

export async function GET(req: Request): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const q = parseQuery(req, servicesQuerySchema);
    if (!q.ok) return q.response;
    const services = await listActiveServices();
    return Response.json({ services });
  } catch (e) {
    return handleError("services.list", e);
  }
}
