import { authErrorResponse, requireAnyAuth } from "@/features/auth/server/session";
import { updateProfileSchema } from "@/modules/account/schemas";
import { getAccountOverview, updateAccountProfile } from "@/modules/account/server/account";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const session = await requireAnyAuth();
    const overview = await getAccountOverview(session.userId);
    if (overview === null) {
      return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    }
    return Response.json(overview);
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes !== null) return authRes;
    return Response.json({ error: "تعذّر تحميل بيانات الحساب حالياً" }, { status: 500 });
  }
}

export async function PATCH(req: Request): Promise<Response> {
  try {
    const session = await requireAnyAuth();

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "طلب غير صالح" }, { status: 400 });
    }

    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "تحقق من الحقول المدخلة", fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 422 }
      );
    }

    const updated = await updateAccountProfile(session.userId, parsed.data);
    return Response.json(updated);
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes !== null) return authRes;
    return Response.json({ error: "تعذّر حفظ التعديلات حالياً، حاول مجدداً" }, { status: 500 });
  }
}
