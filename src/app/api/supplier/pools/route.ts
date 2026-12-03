import { requireAuth } from "@/lib/auth";
import { listSupplierPools } from "@/modules/supplier/portal/server/queries";
import { handleRouteError } from "@/modules/supplier/portal/server/http";

export async function GET(): Promise<Response> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const pools = await listSupplierPools(session.supplierId);
    return Response.json({ pools });
  } catch (e) {
    return handleRouteError(e, "GET pools");
  }
}
