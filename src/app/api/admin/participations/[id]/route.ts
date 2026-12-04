import { requireAuth } from "@/features/auth/server/session";
import { handleError } from "@/modules/admin/server/http";
import { cancelParticipation } from "@/modules/admin/server/pickups";

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await ctx.params;
    await cancelParticipation(id);
    return new Response(null, { status: 204 });
  } catch (e) {
    return handleError("participations.cancel", e);
  }
}
