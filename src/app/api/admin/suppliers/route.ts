import { requireAuth } from "@/features/auth/server/session";
import { handleError, parseQuery } from "@/modules/admin/server/http";
import { supplierListQuerySchema } from "@/modules/admin/schemas";
import { listSuppliers } from "@/modules/admin/server/suppliers";

export async function GET(req: Request): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const q = parseQuery(req, supplierListQuerySchema);
    if (!q.ok) return q.response;
    const suppliers = await listSuppliers(q.data.status);
    return Response.json({ suppliers });
  } catch (e) {
    return handleError("suppliers.list", e);
  }
}
