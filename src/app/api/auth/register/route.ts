import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { safeRedirectPath } from "@/modules/supplier/schemas";

const registerUserSchema = z
  .object({
    displayName: z.string().trim().min(2, "الاسم يجب أن يكون حرفين على الأقل").max(60),
    email: z.string().trim().toLowerCase().email("أدخل بريداً إلكترونياً صالحاً").max(120),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]+/g, ""))
      .pipe(z.string().regex(/^09\d{8}$/, "رقم الهاتف يجب أن يكون سورياً بصيغة 09XXXXXXXX")),
    password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل").max(128),
    redirect: z.string().trim().optional(),
  })
  .strict();

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const parsed = registerUserSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "تحقق من الحقول المدخلة", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  try {
    const existing = await prisma.accountUser.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing !== null) {
      return Response.json(
        { error: "هذا البريد الإلكتروني مسجّل مسبقاً. سجّل الدخول بدلاً من ذلك." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await prisma.accountUser.create({
      data: {
        email: parsed.data.email,
        passwordHash,
        displayName: parsed.data.displayName,
        phone: parsed.data.phone,
        role: "USER",
      },
      select: { id: true, role: true },
    });

    await setSessionCookie(created.id);

    const requested = safeRedirectPath(parsed.data.redirect);
    const isPortal =
      requested !== null &&
      (requested === "/admin" ||
        requested.startsWith("/admin/") ||
        requested === "/supplier" ||
        requested.startsWith("/supplier/"));

    return Response.json(
      {
        role: created.role,
        redirectTo: requested !== null && !isPortal ? requested : "/my-orders",
      },
      { status: 201 }
    );
  } catch {
    return Response.json({ error: "تعذّر إنشاء الحساب حالياً، حاول مجدداً" }, { status: 500 });
  }
}
