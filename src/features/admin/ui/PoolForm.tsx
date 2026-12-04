"use client";

import { Plus, Trash2 } from "lucide-react";
import { POOL_CATEGORIES } from "@/features/admin/schemas";
import type { PoolCategoryValue, TierView } from "@/features/admin/types";
import { CATEGORY_LABELS, Field, GhostButton, inputClass, dollarsToCents, centsToDollars } from "./shared";

export interface PoolFormState {
  title: string;
  description: string;
  category: PoolCategoryValue;
  unitLabel: string;
  imageUrl: string;
  city: string;
  neighborhood: string;
  pickupPoint: string;
  pickupWindow: string;
  basePrice: string;
  maxUnits: string;
  expiresAt: string;
}

export function isCategory(v: string): v is PoolCategoryValue {
  return POOL_CATEGORIES.some((c) => c === v);
}

export function PoolFormFields({
  idPrefix,
  value,
  onChange,
  errors,
  priceLocked = false,
}: {
  idPrefix: string;
  value: PoolFormState;
  onChange: (next: PoolFormState) => void;
  errors: Record<string, string[]>;
  /** True once neighbors have joined: the base price can no longer change. */
  priceLocked?: boolean;
}) {
  const err = (k: string): string | undefined => errors[k]?.[0];
  const set = (patch: Partial<PoolFormState>): void => onChange({ ...value, ...patch });
  const id = (k: string): string => `${idPrefix}-${k}`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field id={id("title")} label="العنوان" error={err("title")}>
          <input id={id("title")} className={inputClass} value={value.title} onChange={(e) => set({ title: e.target.value })} maxLength={120} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field id={id("description")} label="الوصف" error={err("description")}>
          <textarea id={id("description")} rows={3} className={inputClass} value={value.description} onChange={(e) => set({ description: e.target.value })} maxLength={1000} />
        </Field>
      </div>
      <Field id={id("category")} label="الفئة" error={err("category")}>
        <select
          id={id("category")}
          className={inputClass}
          value={value.category}
          onChange={(e) => {
            const v = e.target.value;
            if (isCategory(v)) set({ category: v });
          }}
        >
          {POOL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </Field>
      <Field id={id("unit")} label="وحدة القياس" error={err("unitLabel")}>
        <input id={id("unit")} className={inputClass} value={value.unitLabel} onChange={(e) => set({ unitLabel: e.target.value })} maxLength={40} />
      </Field>
      <Field id={id("city")} label="المدينة" error={err("city")}>
        <input id={id("city")} className={inputClass} value={value.city} onChange={(e) => set({ city: e.target.value })} maxLength={60} />
      </Field>
      <Field id={id("neighborhood")} label="الحي" error={err("neighborhood")} hint="يُعاد حساب مفتاح الموقع تلقائياً عند التغيير">
        <input id={id("neighborhood")} className={inputClass} value={value.neighborhood} onChange={(e) => set({ neighborhood: e.target.value })} maxLength={80} />
      </Field>
      <Field id={id("pickup")} label="نقطة الاستلام" error={err("pickupPoint")}>
        <input id={id("pickup")} className={inputClass} value={value.pickupPoint} onChange={(e) => set({ pickupPoint: e.target.value })} maxLength={160} />
      </Field>
      <Field id={id("window")} label="موعد الاستلام (اختياري)" error={err("pickupWindow")}>
        <input id={id("window")} className={inputClass} value={value.pickupWindow} onChange={(e) => set({ pickupWindow: e.target.value })} maxLength={120} />
      </Field>
      <Field id={id("base")} label="السعر الأساسي للوحدة ($)" error={err("basePriceCents")} hint={priceLocked ? "مقفل بعد انضمام جيران إلى الجمعية" : undefined}>
        <input id={id("base")} disabled={priceLocked} type="number" min="0.01" step="0.01" inputMode="decimal" className={`${inputClass} tabular-nums`} value={value.basePrice} onChange={(e) => set({ basePrice: e.target.value })} dir="ltr" />
      </Field>
      <Field id={id("max")} label="الحد الأقصى للوحدات" error={err("maxUnits")}>
        <input id={id("max")} type="number" min="1" step="1" inputMode="numeric" className={`${inputClass} tabular-nums`} value={value.maxUnits} onChange={(e) => set({ maxUnits: e.target.value })} dir="ltr" />
      </Field>
      <Field id={id("expires")} label="تاريخ الانتهاء" error={err("expiresAt")}>
        <input id={id("expires")} type="datetime-local" className={`${inputClass} tabular-nums`} value={value.expiresAt} onChange={(e) => set({ expiresAt: e.target.value })} dir="ltr" />
      </Field>
      <Field id={id("image")} label="رابط الصورة" error={err("imageUrl")}>
        <input id={id("image")} className={inputClass} value={value.imageUrl} onChange={(e) => set({ imageUrl: e.target.value })} maxLength={500} dir="ltr" />
      </Field>
    </div>
  );
}

// ---------- Tiers ----------

export interface TierRow {
  key: number;
  minUnits: string;
  price: string;
}

let tierKeyCounter = 0;
export function nextTierKey(): number {
  tierKeyCounter += 1;
  return tierKeyCounter;
}

export function rowsFromTiers(tiers: readonly TierView[]): TierRow[] {
  return tiers.map((t) => ({ key: nextTierKey(), minUnits: String(t.minUnits), price: centsToDollars(t.priceCents) }));
}

export function tiersFromRows(rows: readonly TierRow[]): { minUnits: number; priceCents: number }[] | null {
  const out: { minUnits: number; priceCents: number }[] = [];
  for (const r of rows) {
    const minUnits = Number.parseInt(r.minUnits, 10);
    const priceCents = dollarsToCents(r.price);
    if (!Number.isInteger(minUnits) || minUnits < 1 || priceCents === null) return null;
    out.push({ minUnits, priceCents });
  }
  return out;
}

export function TiersEditor({
  idPrefix,
  rows,
  onChange,
  disabled,
}: {
  idPrefix: string;
  rows: TierRow[];
  onChange: (rows: TierRow[]) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      {rows.length === 0 && <p className="text-sm text-ink-muted">لا توجد شرائح، يُباع بالسعر الأساسي.</p>}
      {rows.map((row, i) => (
        <div key={row.key} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <Field id={`${idPrefix}-min-${row.key}`} label={`شريحة ${i + 1}: من (وحدة)`}>
            <input
              id={`${idPrefix}-min-${row.key}`}
              type="number"
              min="1"
              inputMode="numeric"
              dir="ltr"
              disabled={disabled}
              className={`${inputClass} tabular-nums`}
              value={row.minUnits}
              onChange={(e) => onChange(rows.map((r) => (r.key === row.key ? { ...r, minUnits: e.target.value } : r)))}
            />
          </Field>
          <Field id={`${idPrefix}-price-${row.key}`} label="سعر الوحدة ($)">
            <input
              id={`${idPrefix}-price-${row.key}`}
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              dir="ltr"
              disabled={disabled}
              className={`${inputClass} tabular-nums`}
              value={row.price}
              onChange={(e) => onChange(rows.map((r) => (r.key === row.key ? { ...r, price: e.target.value } : r)))}
            />
          </Field>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(rows.filter((r) => r.key !== row.key))}
            aria-label={`حذف الشريحة ${i + 1}`}
            className="pressable mb-0.5 rounded-lg p-2 text-danger hover:bg-surface-subtle disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      {rows.length < 8 && (
        <GhostButton
          disabled={disabled}
          onClick={() => onChange([...rows, { key: nextTierKey(), minUnits: "", price: "" }])}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          إضافة شريحة
        </GhostButton>
      )}
    </div>
  );
}
