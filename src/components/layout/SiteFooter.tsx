import Link from "next/link";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-surface-subtle/70">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:px-8">
        <div className="max-w-md space-y-2">
          <JiwarLogo />
          <p className="text-sm leading-relaxed text-ink-muted">
            منصة الشراء الجماعي الموثّقة للأحياء السورية — نجمع طلبات الجيران في
            نفس الحي مع مورّدين مرخّصين قانونياً للحصول على سعر الجملة المباشر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-ink-muted">
          <Link href="/#pools" className="hover:text-ink">
            حملات الأحياء
          </Link>
          <Link href="/suppliers" className="hover:text-ink">
            المورّدون المعتمدون
          </Link>
          <Link href="/create" className="hover:text-ink">
            افتح جمعية لحيك
          </Link>
          <Link href="/track" className="hover:text-ink">
            تتبع كود الاستلام
          </Link>
          <Link href="/suppliers/register" className="hover:text-ink">
            توثيق حساب مورّد
          </Link>
          <Link href="/admin" className="hover:text-ink">
            لوحة الإدارة
          </Link>
        </div>
      </div>
    </footer>
  );
}
