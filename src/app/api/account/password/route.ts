import { authErrorResponse, requireAnyAuth } from "@/features/auth/server/session";
import { changePasswordSchema } from "@/modules/account/schemas";
import { changeAccountPassword } from "@/modules/account/server/account";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  try {
    const session = await requireAnyAuth();

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "طلب غير صالح" }, { status: 400 });
    }

    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "تحقق من الحقول المدخلة", fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 422 }
      );
    }

    const result = await changeAccountPassword(session.userId, parsed.data);
    if (result === "NO_PASSWORD") {
      return Response.json(
        { error: "حسابك مرتبط بتسجيل الدخول عبر Google، لا توجد كلمة مرور لتغييرها." },
        { status: 409 }
      );
    }
    if (result === "WRONG_PASSWORD") {
      return Response.json(
        {
          error: "كلمة المرور الحالية غير صحيحة",
          fieldErrors: { currentPassword: ["كلمة المرور الحالية غير صحيحة"] },
        },
        { status: 422 }
      );
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes !== null) return authRes;
    return Response.json({ error: "تعذّر تغيير كلمة المرور حالياً، حاول مجدداً" }, { status: 500 });
  }
}
