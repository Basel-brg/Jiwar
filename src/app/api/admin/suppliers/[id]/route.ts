import { requireAuth } from "@/features/auth/server/session";
import { handleError, jsonError } from "@/modules/admin/server/http";
import { getSupplierDetail } from "@/modules/admin/server/suppliers";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await ctx.params;
    const supplier = await getSupplierDetail(id);
    if (supplier === null) return jsonError(404, "NOT_FOUND");
    return Response.json({ supplier });
  } catch (e) {
    return handleError("suppliers.detail", e);
  }
}
