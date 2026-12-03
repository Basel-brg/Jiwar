import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/modules/supplier/ui/LoginForm";
import { safeRedirectPath } from "@/modules/supplier/schemas";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "تسجيل الدخول وإنشاء الحساب" };

export default async function LoginPage(props: {
  searchParams: Promise<{ redirect?: string | string[]; mode?: string | string[] }>;
}) {
  const params = await props.searchParams;
  const rawRedirect = Array.isArray(params.redirect) ? params.redirect[0] : params.redirect;
  const rawMode = Array.isArray(params.mode) ? params.mode[0] : params.mode;
  const target = safeRedirectPath(rawRedirect) ?? undefined;
  const initialMode = rawMode === "register" ? "register" : "login";

  const session = await getSessionUser();
  if (session !== null) {
    const home =
      session.role === "ADMIN"
        ? "/admin"
        : session.role === "SUPPLIER"
          ? "/supplier"
          : "/suppliers";
    redirect(target ?? home);
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_26rem] lg:gap-16 lg:py-20">
      <div className="max-w-md">
        <div className="mb-6">
          <JiwarLogo size="md" />
        </div>
        <h1 className="font-extrabold text-3xl leading-tight text-ink sm:text-4xl">
          حسابك في منصة جِوار
        </h1>
        <p className="mt-4 leading-relaxed text-ink-muted">
          سجّل دخولك أو أنشئ حساباً جديداً عبر البريد الإلكتروني أو Google لتتمكن من فتح
          جمعية لحيك، الانضمام للطلبات الجماعية، وتتبع التجمّعات المكتملة في انتظار
          التوصيل.
        </p>

        {target !== undefined && (
          <div className="mt-5 rounded-xl border border-brand/25 bg-brand/5 px-4 py-3 text-sm text-brand">
            بعد تسجيل الدخول سنعيدك تلقائياً لإكمال خطوتك السابقة.
          </div>
        )}

        <p className="mt-6 text-sm text-ink-muted">
          هل تمثل شركة أو مورّداً معتمداً؟{" "}
          <Link
            href="/suppliers/register"
            className="font-semibold text-brand underline underline-offset-4 hover:text-brand-hover"
          >
            قدّم طلب توثيق مورّد
          </Link>
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7">
        <LoginForm redirect={target} initialMode={initialMode} />
      </div>
    </div>
  );
}
