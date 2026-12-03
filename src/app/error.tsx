"use client";

import { RotateCcw } from "lucide-react";
import { JiwarLogo } from "@/components/brand/JiwarLogo";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <JiwarLogo variant="vertical" size="sm" />
      <h1 className="mt-8 text-3xl font-bold text-ink">
        تعذّر تحميل بيانات الحي مؤقتاً
      </h1>
      <p className="mt-3 text-base leading-relaxed text-ink-muted">
        حدث انقطاع عابر أثناء الاتصال بالخادم. بيانات حجوزات الجيران وأكواد
        الاستلام محفوظة بالكامل.
      </p>
      <button
        type="button"
        onClick={reset}
        className="pressable mt-8 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-surface hover:bg-brand-hover"
      >
        <RotateCcw className="h-4 w-4" />
        إعادة المحاولة الآن
      </button>
    </section>
  );
}
