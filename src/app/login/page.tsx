import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/modules/supplier/ui/LoginForm";
import { safeRedirectPath } from "@/modules/supplier/schemas";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function LoginPage(props: { searchParams: Promise<{ redirect?: string | string[] }> }) {
  const params = await props.searchParams;
  const raw = Array.isArray(params.redirect) ? params.redirect[0] : params.redirect;
  const target = safeRedirectPath(raw) ?? undefined;

  const session = await getSessionUser();
  if (session !== null) {
    redirect(session.role === "ADMIN" ? "/admin" : "/supplier");
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_24rem] lg:gap-16 lg:py-20">
      <div className="max-w-md">
        <div className="mb-6">
          <JiwarLogo size="md" />
        </div>
        <h1 className="font-extrabold text-3xl leading-tight text-ink sm:text-4xl">
          أهلاً بعودتك إلى بوابة جِوار
        </h1>
        <p className="mt-4 leading-relaxed text-ink-muted">
          للمورّدين الموثّقين وفريق الإدارة. تابع حالة توثيقك، أدِر عروض الجملة، وأكّد أكواد استلام الجيران.
        </p>
        <p className="mt-6 text-sm text-ink-muted">
          لست مورّداً بعد؟{" "}
          <Link href="/suppliers/register" className="font-semibold text-brand underline underline-offset-4 hover:text-brand-hover">
            قدّم طلب توثيق
          </Link>
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7">
        <LoginForm redirect={target} />
      </div>
    </div>
  );
}
