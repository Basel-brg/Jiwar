"use client";

import type { ReactNode } from "react";
import {
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  EmptyState,
  ErrorState,
  LoadingRows,
  ToastView,
  useToast,
  type ConfirmConfig,
  type ToastState,
} from "@/components/ui";
import type { PoolCategoryValue, PoolStatusValue, SupplierStatusValue } from "../types";

export {
  ConfirmDialog,
  Drawer,
  EmptyState,
  ErrorState,
  LoadingRows,
  ToastView,
  useToast,
  type ConfirmConfig,
  type ToastState,
};

// ---------- Labels & formatting ----------

export const POOL_STATUS_LABELS: Record<PoolStatusValue, string> = {
  OPEN: "مفتوحة",
  LOCKED: "مقفلة",
  SHIPPING: "قيد الشحن",
  DELIVERED: "مُسلَّمة",
  EXPIRED: "منتهية",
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

const POOL_STATUS_VARIANT: Record<PoolStatusValue, "accent" | "gold" | "neutral" | "success"> = {
  OPEN: "accent",
  LOCKED: "gold",
  SHIPPING: "neutral",
  DELIVERED: "success",
  EXPIRED: "neutral",
};

const SUPPLIER_STATUS_VARIANT: Record<
  SupplierStatusValue,
  "gold" | "success" | "danger" | "dangerSoft"
> = {
  PENDING: "gold",
  APPROVED: "success",
  REJECTED: "danger",
  SUSPENDED: "dangerSoft",
};

export function PoolStatusBadge({ status }: { status: PoolStatusValue }) {
  return (
    <Badge
      variant={POOL_STATUS_VARIANT[status]}
      className={status === "SHIPPING" ? "text-brand" : undefined}
    >
      {POOL_STATUS_LABELS[status]}
    </Badge>
  );
}

export function SupplierStatusBadge({ status }: { status: SupplierStatusValue }) {
  return <Badge variant={SUPPLIER_STATUS_VARIANT[status]}>{SUPPLIER_STATUS_LABELS[status]}</Badge>;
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
    <Button
      type={type}
      variant="primary"
      size="md"
      pending={pending}
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg text-canvas"
    >
      {children}
    </Button>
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
    <Button
      type="button"
      variant={danger === true ? "dangerGhost" : "ghost"}
      size="md"
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg px-3"
    >
      {children}
    </Button>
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
