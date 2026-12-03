"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, X } from "lucide-react";
import type { PoolCategoryValue, PoolStatusValue, SupplierStatusValue } from "@/modules/admin/types";

// ---------- API ----------

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; fieldErrors: Record<string, string[]> };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function readFieldErrors(v: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!isRecord(v)) return out;
  for (const [key, val] of Object.entries(v)) {
    if (Array.isArray(val)) {
      out[key] = val.filter((x): x is string => typeof x === "string");
    }
  }
  return out;
}

type RequestInitLite = { method?: string; body?: unknown; signal?: AbortSignal };

async function send(url: string, init?: RequestInitLite): Promise<Response | null> {
  try {
    return await fetch(url, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init?.signal,
      cache: "no-store",
    });
  } catch {
    return null;
  }
}

async function failure(res: Response | null): Promise<ApiResult<never>> {
  if (res === null) return { ok: false, status: 0, error: "NETWORK", fieldErrors: {} };
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return {
    ok: false,
    status: res.status,
    error: isRecord(json) && typeof json.error === "string" ? json.error : "INTERNAL",
    fieldErrors: isRecord(json) ? readFieldErrors(json.fieldErrors) : {},
  };
}

/** JSON request; the server contract (modules/admin/types.ts) defines T. */
export async function apiRequest<T>(url: string, init?: RequestInitLite): Promise<ApiResult<T>> {
  const res = await send(url, init);
  if (res === null || !res.ok) return failure(res);
  try {
    const data = await res.json();
    return { ok: true, data };
  } catch {
    return failure(null);
  }
}

/** Request whose success response has no body (204). */
export async function apiRequestVoid(url: string, init?: RequestInitLite): Promise<ApiResult<null>> {
  const res = await send(url, init);
  if (res === null || !res.ok) return failure(res);
  return { ok: true, data: null };
}

const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: "انتهت الجلسة، سجّل الدخول من جديد",
  FORBIDDEN_ROLE: "لا تملك صلاحية لهذا الإجراء",
  VALIDATION_ERROR: "تحقق من الحقول المُدخلة",
  INVALID_JSON: "بيانات غير صالحة",
  NOT_FOUND: "العنصر غير موجود أو حُذف",
  INVALID_TRANSITION: "هذا الإجراء غير متاح لحالة المورّد الحالية",
  MAX_BELOW_CLAIMED: "الحد الأقصى أقل من الوحدات المحجوزة فعلياً",
  TIERS_CONFLICT: "السعر أو الحد الأقصى الجديد يتعارض مع الشرائح الحالية، عدّل الشرائح أولاً",
  INVALID_TIERS: "الشرائح غير صالحة: الأسعار يجب أن تنخفض والكميات أن تزيد",
  SAME_STATUS: "الجمعية في هذه الحالة أصلاً",
  SERVICE_NOT_FOUND: "الخدمة غير متاحة أو مورّدها غير موثّق",
  CODE_NOT_FOUND: "لا توجد مشاركة بهذا الكود",
  ALREADY_PICKED_UP: "تم استلام هذه الحصة مسبقاً",
  NETWORK: "تعذّر الاتصال بالخادم",
  INTERNAL: "حدث خطأ غير متوقع، حاول مجدداً",
};

export function errorMessage(code: string): string {
  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES.INTERNAL ?? "حدث خطأ";
}

export function firstFieldError(r: { error: string; fieldErrors: Record<string, string[]> }): string {
  for (const msgs of Object.values(r.fieldErrors)) {
    const first = msgs[0];
    if (first !== undefined) return first;
  }
  return errorMessage(r.error);
}

// ---------- Labels & formatting ----------

export const POOL_STATUS_LABELS: Record<PoolStatusValue, string> = {
  OPEN: "مفتوحة",
  LOCKED: "مقفلة",
  SHIPPING: "قيد الشحن",
  DELIVERED: "مُسلَّمة",
};

export const CATEGORY_LABELS: Record<PoolCategoryValue, string> = {
  SOLAR: "طاقة شمسية",
  FUEL: "تدفئة ومازوت",
  GROCERIES: "مونة البيت",
  UNIVERSITY: "مستلزمات جامعية",
};

export const SUPPLIER_STATUS_LABELS: Record<SupplierStatusValue, string> = {
  PENDING: "قيد المراجعة",
  APPROVED: "موثّق",
  REJECTED: "مرفوض",
  SUSPENDED: "مجمَّد",
};

const dateFmt = new Intl.DateTimeFormat("ar-SY-u-nu-latn", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}

export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function dollarsToCents(input: string): number | null {
  const n = Number.parseFloat(input);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

export function centsToDollars(cents: number): string {
  return (cents / 100).toString();
}

const POOL_STATUS_TONE: Record<PoolStatusValue, string> = {
  OPEN: "border border-accent/50 bg-accent-soft text-ink",
  LOCKED: "border border-gold/50 bg-gold-soft text-ink",
  SHIPPING: "bg-surface-subtle text-brand",
  DELIVERED: "bg-success text-surface",
};

const SUPPLIER_STATUS_TONE: Record<SupplierStatusValue, string> = {
  PENDING: "border border-gold/50 bg-gold-soft text-ink",
  APPROVED: "bg-success text-surface",
  REJECTED: "bg-danger text-surface",
  SUSPENDED: "bg-danger/10 text-danger",
};

export function PoolStatusBadge({ status }: { status: PoolStatusValue }) {
  return (
    <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${POOL_STATUS_TONE[status]}`}>
      {POOL_STATUS_LABELS[status]}
    </span>
  );
}

export function SupplierStatusBadge({ status }: { status: SupplierStatusValue }) {
  return (
    <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${SUPPLIER_STATUS_TONE[status]}`}>
      {SUPPLIER_STATUS_LABELS[status]}
    </span>
  );
}

// ---------- Form primitives ----------

export const inputClass =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 disabled:opacity-60";

export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold text-ink-muted">
        {label}
      </label>
      {children}
      {hint !== undefined && <p className="text-xs text-ink-muted">{hint}</p>}
      {error !== undefined && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function PrimaryButton({
  children,
  pending,
  disabled,
  onClick,
  type = "button",
}: {
  children: ReactNode;
  pending?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={pending === true || disabled === true}
      className="pressable inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:opacity-60"
    >
      {pending === true && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  disabled,
  danger,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`pressable inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-surface-subtle disabled:opacity-60 ${
        danger === true ? "border-danger/40 text-danger" : "border-border text-ink"
      }`}
    >
      {children}
    </button>
  );
}

// ---------- States ----------

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border" aria-busy="true" aria-label="جارٍ التحميل">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 px-4 py-4">
          <div className="h-4 w-1/3 rounded bg-surface-subtle" />
          <div className="h-4 w-1/5 rounded bg-surface-subtle" />
          <div className="ms-auto h-4 w-16 rounded bg-surface-subtle" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-center" role="alert">
      <AlertTriangle className="h-6 w-6 text-danger" aria-hidden="true" />
      <p className="text-sm text-ink-muted">{message}</p>
      <GhostButton onClick={onRetry}>
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        إعادة المحاولة
      </GhostButton>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <p className="px-4 py-12 text-center text-sm text-ink-muted">{message}</p>;
}

// ---------- Toast ----------

export interface ToastState {
  id: number;
  tone: "success" | "error";
  message: string;
}

export function useToast(): { toast: ToastState | null; show: (tone: ToastState["tone"], message: string) => void } {
  const [toast, setToast] = useState<ToastState | null>(null);
  const counter = useRef(0);
  const show = useCallback((tone: ToastState["tone"], message: string) => {
    counter.current += 1;
    setToast({ id: counter.current, tone, message });
  }, []);
  useEffect(() => {
    if (toast === null) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);
  return { toast, show };
}

export function ToastView({ toast }: { toast: ToastState | null }) {
  if (toast === null) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 start-4 z-[70] flex max-w-sm items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg ${
        toast.tone === "success"
          ? "border-success/30 bg-surface text-success"
          : "border-danger/30 bg-surface text-danger"
      }`}
    >
      {toast.tone === "success" ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      {toast.message}
    </div>
  );
}

// ---------- Drawer ----------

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

// ---------- Confirm dialog ----------

export interface ConfirmConfig {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  typedPhrase?: string;
  reason?: { label: string; minLength: number; required: boolean };
  onConfirm: (reason: string) => Promise<string | null>;
}

export function ConfirmDialog({ config, onClose }: { config: ConfirmConfig; onClose: () => void }) {
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && !pending) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, pending]);

  const reasonOk =
    config.reason === undefined ||
    (!config.reason.required && reason.trim().length === 0) ||
    reason.trim().length >= config.reason.minLength;
  const phraseOk = config.typedPhrase === undefined || typed.trim() === config.typedPhrase;

  async function submit(): Promise<void> {
    if (pending || !reasonOk || !phraseOk) return;
    setPending(true);
    setError(null);
    const err = await config.onConfirm(reason.trim());
    setPending(false);
    if (err === null) onClose();
    else setError(err);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="إلغاء"
        onClick={pending ? undefined : onClose}
        className="absolute inset-0 bg-ink/50"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-2xl"
      >
        <h3 id="confirm-title" className="text-base font-bold text-ink">
          {config.title}
        </h3>
        <p className="text-sm leading-relaxed text-ink-muted">{config.description}</p>
        {config.reason !== undefined && (
          <Field id="confirm-reason" label={config.reason.label}>
            <textarea
              id="confirm-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={inputClass}
            />
          </Field>
        )}
        {config.typedPhrase !== undefined && (
          <Field id="confirm-typed" label={`اكتب «${config.typedPhrase}» للتأكيد`}>
            <input
              id="confirm-typed"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className={inputClass}
              autoComplete="off"
            />
          </Field>
        )}
        {error !== null && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <GhostButton onClick={onClose} disabled={pending}>
            تراجع
          </GhostButton>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={pending || !reasonOk || !phraseOk}
            className={`pressable inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-canvas disabled:opacity-50 ${
              config.danger === true ? "bg-danger" : "bg-brand hover:bg-brand-hover"
            }`}
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {config.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- URL helper ----------

export function buildQuery(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v.length > 0) sp.set(k, v);
  }
  const s = sp.toString();
  return s.length > 0 ? `?${s}` : "";
}
