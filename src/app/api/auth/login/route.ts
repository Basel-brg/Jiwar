import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import { loginSchema, safeRedirectPath } from "@/modules/supplier/schemas";

let dummyHashPromise: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword("jiwar-dummy-password-for-timing");
  return dummyHashPromise;
}

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "تحقق من الحقول المدخلة", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  try {
    const user = await prisma.accountUser.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, role: true, passwordHash: true },
    });

    if (user !== null && user.passwordHash === null) {
      return Response.json(
        { error: "هذا الحساب مرتبط بتسجيل الدخول عبر Google أو Firebase. استخدم زر Google للدخول." },
        { status: 401 }
      );
    }

    const hash = user?.passwordHash ?? (await getDummyHash());
    const ok = await verifyPassword(hash, parsed.data.password);
    if (user === null || !ok) {
      return Response.json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" }, { status: 401 });
    }

    await setSessionCookie(user.id);

    const home =
      user.role === "ADMIN" ? "/admin" : user.role === "SUPPLIER" ? "/supplier" : "/my-orders";
    const requested = safeRedirectPath(parsed.data.redirect);

    const blockedPortal =
      user.role === "ADMIN"
        ? "/supplier"
        : user.role === "SUPPLIER"
          ? "/admin"
          : null;

    const isForbiddenTarget =
      requested !== null &&
      ((blockedPortal !== null &&
        (requested === blockedPortal || requested.startsWith(`${blockedPortal}/`))) ||
        (user.role === "USER" &&
          (requested === "/admin" ||
            requested.startsWith("/admin/") ||
            requested === "/supplier" ||
            requested.startsWith("/supplier/"))));

    return Response.json({
      role: user.role,
      redirectTo: requested !== null && !isForbiddenTarget ? requested : home,
    });
  } catch {
    return Response.json({ error: "تعذّر تسجيل الدخول حالياً، حاول مجدداً" }, { status: 500 });
  }
}
