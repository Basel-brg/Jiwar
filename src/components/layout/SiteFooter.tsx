import Link from "next/link";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-surface-subtle/60">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-md space-y-3">
            <JiwarLogo variant="horizontal" size="sm" />
            <p className="text-sm leading-relaxed text-ink-muted">
              تجمع جوار طلبات الجيران لشراء الأساسيات بسعر الجملة.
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
              المورّدون
            </Link>
            <Link href="/create" className="transition-colors hover:text-ink">
              افتح جمعية
            </Link>
            <Link href="/track" className="transition-colors hover:text-ink">
              تتبع حجزي
            </Link>
            <Link
              href="/suppliers/register"
              className="transition-colors hover:text-ink"
            >
              انضم كمورّد
            </Link>
          </nav>
        </div>

        <div className="mt-8 border-t border-border pt-6 text-center text-xs font-medium text-ink-muted sm:text-start">
          جميع المورّدين موثّقون قانونياً قبل نشر أي عرض.
        </div>
      </div>
    </footer>
  );
}
