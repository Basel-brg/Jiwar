"use client";

import { RefreshCw } from "lucide-react";

export default function SupplierError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold text-ink">تعذّر تحميل لوحة المورّد</h1>
      <p className="text-ink-muted">حدث خطأ غير متوقع أثناء جلب بياناتك. حاول مرة أخرى.</p>
      <button type="button" onClick={reset} className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover">
        <RefreshCw className="size-4" aria-hidden="true" />
        إعادة المحاولة
      </button>
    </main>
  );
}
