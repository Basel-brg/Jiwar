import { requireAuth } from "@/features/auth/server/session";
import { handleError, parseBody } from "@/modules/admin/server/http";
import { verificationBodySchema } from "@/modules/admin/schemas";
import { applyVerification } from "@/modules/admin/server/suppliers";

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await ctx.params;
    const body = await parseBody(req, verificationBodySchema);
    if (!body.ok) return body.response;
    const verificationStatus = await applyVerification(id, body.data.action, body.data.reason);
    return Response.json({ id, verificationStatus });
  } catch (e) {
    return handleError("suppliers.verification", e);
  }
}
