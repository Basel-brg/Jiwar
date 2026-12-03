"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";

export type ToastState = { kind: "success" | "error"; text: string } | null;

export function useToast() {
  const [toast, setToast] = useState<ToastState>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((kind: "success" | "error", text: string) => {
    if (timer.current !== null) clearTimeout(timer.current);
    setToast({ kind, text });
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    []
  );
  return { toast, show };
}

export function ToastView({ toast }: { toast: ToastState }) {
  if (toast === null) return null;
  const isError = toast.kind === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-ink shadow-lg"
    >
      {isError ? (
        <AlertCircle className="size-5 shrink-0 text-danger" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden="true" />
      )}
      <span>{toast.text}</span>
    </div>
  );
}
