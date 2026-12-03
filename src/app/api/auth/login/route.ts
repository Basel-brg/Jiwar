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

    const hash = user?.passwordHash ?? (await getDummyHash());
    const ok = await verifyPassword(hash, parsed.data.password);
    if (user === null || !ok) {
      return Response.json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" }, { status: 401 });
    }

    await setSessionCookie(user.id);

    const home = user.role === "ADMIN" ? "/admin" : "/supplier";
    const otherPortal = user.role === "ADMIN" ? "/supplier" : "/admin";
    const requested = safeRedirectPath(parsed.data.redirect);
    const useRequested =
      requested !== null && requested !== otherPortal && !requested.startsWith(`${otherPortal}/`);

    return Response.json({ role: user.role, redirectTo: useRequested ? requested : home });
  } catch {
    return Response.json({ error: "تعذّر تسجيل الدخول حالياً، حاول مجدداً" }, { status: 500 });
  }
}
