import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";
import { safeRedirectPath } from "@/modules/supplier/schemas";

const firebaseAuthSchema = z
  .object({
    idToken: z.string().trim().min(20),
    displayName: z.string().trim().min(2).max(60).optional(),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]+/g, ""))
      .pipe(z.string().regex(/^09\d{8}$/, "رقم الهاتف يجب أن يكون سورياً بصيغة 09XXXXXXXX"))
      .optional(),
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

  const parsed = firebaseAuthSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "بيانات المصادقة غير صالحة", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  try {
    const adminAuth = getFirebaseAdminAuth();
    const decoded = await adminAuth.verifyIdToken(parsed.data.idToken);

    const email = typeof decoded.email === "string" ? decoded.email.trim().toLowerCase() : null;
    if (email === null || email.length === 0) {
      return Response.json(
        { error: "حساب المصادقة لا يحتوي على بريد إلكتروني صالح" },
        { status: 422 }
      );
    }

    const signInProvider =
      typeof decoded.firebase?.sign_in_provider === "string"
        ? decoded.firebase.sign_in_provider
        : "firebase";
    const providerKey = `firebase:${signInProvider}`;
    const externalSubject = decoded.uid;

    // 1. Bind strictly by (provider, externalSubject) — never auto-merge by email alone.
    const existingIdentity = await prisma.authIdentity.findUnique({
      where: {
        provider_externalSubject: {
          provider: providerKey,
          externalSubject,
        },
      },
      select: {
        user: { select: { id: true, role: true } },
      },
    });

    let userId: string;
    let role: "USER" | "SUPPLIER" | "ADMIN";

    if (existingIdentity !== null) {
      userId = existingIdentity.user.id;
      role = existingIdentity.user.role;
    } else {
      const emailOwner = await prisma.accountUser.findUnique({
        where: { email },
        select: { id: true },
      });
      if (emailOwner !== null) {
        return Response.json(
          {
            error:
              "يوجد حساب مسجّل مسبقاً بهذا البريد الإلكتروني بطريقة دخول أخرى. يرجى تسجيل الدخول بالبريد وكلمة المرور.",
          },
          { status: 409 }
        );
      }

      const tokenName = typeof decoded.name === "string" ? decoded.name.trim() : "";
      const resolvedName =
        parsed.data.displayName ?? (tokenName.length >= 2 ? tokenName.slice(0, 60) : email.split("@")[0]);

      const created = await prisma.$transaction(async (tx) => {
        const user = await tx.accountUser.create({
          data: {
            email,
            passwordHash: null,
            displayName: resolvedName,
            phone: parsed.data.phone ?? null,
            role: "USER",
          },
          select: { id: true, role: true },
        });
        await tx.authIdentity.create({
          data: {
            userId: user.id,
            provider: providerKey,
            externalSubject,
          },
        });
        return user;
      });
      userId = created.id;
      role = created.role;
    }

    await setSessionCookie(userId);

    const home = role === "ADMIN" ? "/admin" : role === "SUPPLIER" ? "/supplier" : "/my-orders";
    const requested = safeRedirectPath(parsed.data.redirect);
    const isForbidden =
      requested !== null &&
      role === "USER" &&
      (requested === "/admin" ||
        requested.startsWith("/admin/") ||
        requested === "/supplier" ||
        requested.startsWith("/supplier/"));

    return Response.json({
      role,
      redirectTo: requested !== null && !isForbidden ? requested : home,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("ID token") || message.includes("auth/")) {
      return Response.json(
        { error: "انتهت صلاحية جلسة Firebase أو الرمز غير صالح. أعد المحاولة." },
        { status: 401 }
      );
    }
    return Response.json({ error: "تعذّر التحقق من تسجيل الدخول حالياً" }, { status: 500 });
  }
}
