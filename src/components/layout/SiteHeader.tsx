import Link from "next/link";
import { ShieldCheck, PlusCircle, Search, Building2, LockKeyhole } from "lucide-react";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="pressable rounded-lg">
          <JiwarLogo showTagline />
        </Link>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-1 md:flex"
        >
          <Link
            href="/#pools"
            className="pressable rounded-lg px-3.5 py-2 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            حملات الأحياء
          </Link>
          <Link
            href="/suppliers"
            className="pressable inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            <ShieldCheck className="h-4 w-4 text-brand" />
            المورّدون الموثّقون
          </Link>
          <Link
            href="/track"
            className="pressable inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            <Search className="h-4 w-4 text-ink-muted" />
            تتبع كود الاستلام
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/suppliers/register"
            className="pressable hidden items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:border-brand/40 sm:inline-flex"
          >
            <Building2 className="h-4 w-4 text-brand" />
            انضم كمورّد موثّق
          </Link>
          <Link
            href="/create"
            className="pressable inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
          >
            <PlusCircle className="h-4 w-4" />
            افتح جمعية لحيك
          </Link>
          <Link
            href="/admin"
            title="بوابة الإدارة والمورّدين"
            className="pressable inline-flex items-center justify-center rounded-xl border border-border bg-surface p-2.5 text-ink-muted hover:border-brand/40 hover:text-ink"
            aria-label="بوابة الإدارة والمورّدين"
          >
            <LockKeyhole className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
