"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

export function Drawer({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex">
      <button
        type="button"
        aria-label="إغلاق"
        onClick={onClose}
        className="absolute inset-0 bg-ink/40"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative ms-0 me-auto h-full w-full max-w-3xl overflow-y-auto border-s border-border bg-canvas shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-canvas px-5 py-3">
          <h2 className="truncate text-base font-bold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق اللوحة"
            className="pressable rounded-lg p-2 text-ink-muted hover:bg-surface-subtle"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-6 p-5">{children}</div>
      </aside>
    </div>
  );
}
