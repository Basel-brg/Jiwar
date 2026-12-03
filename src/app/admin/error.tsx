"use client";

import { RotateCcw } from "lucide-react";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center" role="alert">
      <h1 className="font-display text-2xl font-bold text-ink">تعذّر تحميل لوحة الإدارة</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">
        حدث خطأ أثناء جلب البيانات. لم يتغيّر شيء في السجلات، يمكنك المحاولة مجدداً.
      </p>
      <button
        type="button"
        onClick={reset}
        className="pressable mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        إعادة المحاولة
      </button>
    </section>
  );
}
