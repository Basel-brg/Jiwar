"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ToastTone = "success" | "error";

export interface ToastState {
  id: number;
  tone: ToastTone;
  message: string;
}

export function useToast(): {
  toast: ToastState | null;
  show: (tone: ToastTone, message: string) => void;
} {
  const [toast, setToast] = useState<ToastState | null>(null);
  const counter = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((tone: ToastTone, message: string) => {
    if (timer.current !== null) clearTimeout(timer.current);
    counter.current += 1;
    setToast({ id: counter.current, tone, message });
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

export function ToastView({ toast, className }: { toast: ToastState | null; className?: string }) {
  if (toast === null) return null;
  const isError = toast.tone === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "fixed bottom-[max(1rem,env(safe-area-inset-bottom))] start-4 z-[70] flex max-w-sm items-center gap-2.5 rounded-xl border bg-surface px-4 py-3 text-sm font-semibold shadow-lg",
        isError ? "border-danger/30 text-danger" : "border-success/30 text-success",
        className
      )}
    >
      {isError ? (
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{toast.message}</span>
    </div>
  );
}
