import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-surface-subtle/70">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-md space-y-2.5">
            <JiwarLogo />
            <p className="text-sm leading-relaxed text-ink-muted">
              منصة الشراء الجماعي الموثّقة للأحياء السورية — نجمع طلبات الجيران
              في نفس الحي مع مورّدين مرخّصين قانونياً للحصول على سعر الجملة
              المباشر.
            </p>
          </div>

          <nav
            aria-label="روابط التذييل"
            className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-ink-muted"
          >
            <Link href="/" className="transition-colors hover:text-ink">
              حملات الأحياء
            </Link>
            <Link href="/suppliers" className="transition-colors hover:text-ink">
              المورّدون الموثّقون
            </Link>
            <Link href="/create" className="transition-colors hover:text-ink">
              افتح جمعية لحيك
            </Link>
            <Link href="/track" className="transition-colors hover:text-ink">
              تتبع كود الاستلام
            </Link>
            <Link
              href="/suppliers/register"
              className="transition-colors hover:text-ink"
            >
              انضم كمورّد موثّق
            </Link>
            <Link href="/admin" className="transition-colors hover:text-ink">
              بوابة الإدارة
            </Link>
          </nav>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <ShieldCheck className="h-4 w-4 text-brand" />
            جميع المورّدين مفحوصو السجل التجاري والترخيص قبل إدراج أي عرض
          </span>
          <span>جِوار · تسعير جملة لحظي لخدمة سكان الحي الواحد</span>
        </div>
      </div>
    </footer>
  );
}
