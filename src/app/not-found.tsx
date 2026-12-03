import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <JiwarLogo variant="vertical" size="sm" />
      <h1 className="mt-8 text-3xl font-bold text-ink">
        هذه الحملة أو الصفحة غير موجودة
      </h1>
      <p className="mt-3 text-base leading-relaxed text-ink-muted">
        ربما انتهى الرابط الذي تبحث عنه أو تغيّر عنوان الجمعية. يمكنك العودة
        لاستعراض جمعيات الأحياء المفتوحة حالياً.
      </p>
      <Link
        href="/"
        className="pressable mt-8 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-surface hover:bg-brand-hover"
      >
        <ArrowRight className="h-4 w-4" />
        العودة إلى جمعيات الأحياء
      </Link>
    </section>
  );
}
