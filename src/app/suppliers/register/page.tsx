import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/features/auth/server/session";
import { SupplierRegisterForm } from "@/features/suppliers/ui/register/SupplierRegisterForm";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

export const metadata: Metadata = {
  title: "انضم كمورّد موثّق",
  description: "قدّم مستنداتك القانونية لتصبح مورّداً معتمداً على جِوار وتفتح عروض الجملة أمام الأحياء.",
};

export default async function SupplierRegisterPage() {
  const session = await getSessionUser();
  if (session?.role === "SUPPLIER") redirect("/supplier");
  if (session?.role === "ADMIN") redirect("/admin");

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <header className="max-w-2xl">
        <div className="mb-6">
          <JiwarLogo size="md" />
        </div>
        <h1 className="font-extrabold text-3xl leading-tight text-ink sm:text-4xl">
          كل مورّد على جِوار موثّق قانونياً قبل أن يرى الجيران عروضه
        </h1>
        <p className="mt-4 leading-relaxed text-ink-muted">
          الجيران يدفعون مسبقاً ضمن جمعية الحي، ولذلك لا نسمح بنشر أي عرض إلا بعد أن يراجع فريقنا سجلك التجاري ورخصتك.
          هذه الخطوة هي ما يجعل الشراء الجماعي آمناً للجميع، وتحميك أنت أيضاً من الانتحال.
        </p>
        <ul className="mt-6 space-y-2 text-sm leading-relaxed text-ink">
          <li>تُراجَع الطلبات خلال يوم إلى ثلاثة أيام عمل.</li>
          <li>تتابع حالة طلبك من لوحتك فور التسجيل، وإن رُفض الطلب ترى السبب وتحدّث مستنداتك.</li>
          <li>بعد الموافقة تضيف خدماتك وشرائح سعر الجملة وتستقبل جمعيات الأحياء.</li>
        </ul>
        <p className="mt-6 text-sm text-ink-muted">
          لديك حساب؟{" "}
          <Link href="/login" className="font-semibold text-brand underline underline-offset-4 hover:text-brand-hover">
            سجّل الدخول
          </Link>
        </p>
      </header>

      <div className="mt-12">
        <SupplierRegisterForm />
      </div>
    </div>
  );
}
