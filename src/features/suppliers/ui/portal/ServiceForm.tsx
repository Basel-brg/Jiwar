"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/api-client";
import {
  PORTAL_CATEGORY_LABELS as CATEGORY_LABELS,
  CATEGORY_VALUES,
  MAX_TIERS,
  serviceCreateSchema,
  type ServiceView,
} from "@/features/suppliers/schemas";
import {
  createSupplierServiceRequest,
  updateSupplierServiceRequest,
} from "../suppliers-client";

interface TierRow {
  key: number;
  minUnits: string;
  price: string;
}

function dollars(cents: number): string {
  return (cents / 100).toString();
}

function toCents(value: string): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? Math.round(n * 100) : Number.NaN;
}

const inputCls =
  "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 disabled:opacity-60";

function FieldError({ errors, name }: { errors: Record<string, string[]>; name: string }) {
  const list = errors[name];
  if (list === undefined || list.length === 0) return null;
  return (
    <p id={`err-${name}`} className="mt-1 text-xs font-medium text-danger">
      {list[0]}
    </p>
  );
}

export function ServiceForm({
  service,
  onSaved,
  onCancel,
}: {
  service: ServiceView | null;
  onSaved: (s: ServiceView, created: boolean) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(service?.title ?? "");
  const [description, setDescription] = useState(service?.description ?? "");
  const [category, setCategory] = useState<ServiceView["category"]>(service?.category ?? "SOLAR");
  const [unitLabel, setUnitLabel] = useState(service?.unitLabel ?? "");
  const [imageUrl, setImageUrl] = useState(service?.imageUrl ?? "");
  const [basePrice, setBasePrice] = useState(service ? dollars(service.basePriceCents) : "");
  const [maxUnits, setMaxUnits] = useState(service ? String(service.maxUnits) : "");
  const [isActive, setIsActive] = useState(service?.isActive ?? true);
  const [tiers, setTiers] = useState<TierRow[]>(
    service !== null && service.tiers.length > 0
      ? service.tiers.map((t, i) => ({ key: i, minUnits: String(t.minUnits), price: dollars(t.priceCents) }))
      : [{ key: 0, minUnits: "", price: "" }]
  );
  const [nextKey, setNextKey] = useState(service?.tiers.length ?? 1);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);

  function updateTier(key: number, patch: Partial<TierRow>) {
    setTiers((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setFormError(null);
    const payload = {
      title,
      description,
      category,
      unitLabel,
      imageUrl,
      basePriceCents: toCents(basePrice),
      maxUnits: Number.parseInt(maxUnits, 10),
      isActive,
      tiers: tiers.map((t) => ({ minUnits: Number.parseInt(t.minUnits, 10), priceCents: toCents(t.price) })),
    };
    const check = serviceCreateSchema.safeParse(payload);
    if (!check.success) {
      const next: Record<string, string[]> = {};
      for (const issue of check.error.issues) {
        const key = issue.path.join(".");
        // NaN inputs surface as "Expected number"; show a friendlier message.
        const msg = issue.code === "invalid_type" ? "أدخل قيمة رقمية صحيحة" : issue.message;
        next[key] = [...(next[key] ?? []), msg];
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const saved =
        service === null
          ? await createSupplierServiceRequest(check.data)
          : await updateSupplierServiceRequest(service.id, check.data);
      onSaved(saved, service === null);
    } catch (err) {
      const fieldErrs = getApiFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) setErrors(fieldErrs);
      setFormError(getApiErrorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={service === null ? "إضافة عرض جملة" : "تعديل عرض جملة"}
      className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-ink">{service === null ? "عرض جملة جديد" : "تعديل العرض"}</h3>
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          aria-label="إغلاق النموذج"
          className="pressable rounded-lg p-2 text-ink-muted hover:bg-surface-subtle"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="svc-title" className="mb-1.5 block text-sm font-semibold text-ink">العنوان</label>
          <input id="svc-title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={pending} className={inputCls} aria-describedby="err-title" />
          <FieldError errors={errors} name="title" />
        </div>
        <div>
          <label htmlFor="svc-category" className="mb-1.5 block text-sm font-semibold text-ink">الفئة</label>
          <select
            id="svc-category"
            value={category}
            disabled={pending}
            onChange={(e) => {
              const next = CATEGORY_VALUES.find((c) => c === e.target.value);
              if (next !== undefined) setCategory(next);
            }}
            className={inputCls}
          >
            {CATEGORY_VALUES.map((c) => (
              <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="svc-desc" className="mb-1.5 block text-sm font-semibold text-ink">الوصف</label>
          <textarea id="svc-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} disabled={pending} className={inputCls} aria-describedby="err-description" />
          <FieldError errors={errors} name="description" />
        </div>
        <div>
          <label htmlFor="svc-unit" className="mb-1.5 block text-sm font-semibold text-ink">وحدة القياس</label>
          <input id="svc-unit" value={unitLabel} onChange={(e) => setUnitLabel(e.target.value)} placeholder="مثال: لوح، برميل، كيس" disabled={pending} className={inputCls} aria-describedby="err-unitLabel" />
          <FieldError errors={errors} name="unitLabel" />
        </div>
        <div>
          <label htmlFor="svc-image" className="mb-1.5 block text-sm font-semibold text-ink">رابط الصورة (https)</label>
          <input id="svc-image" dir="ltr" inputMode="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://" disabled={pending} className={`${inputCls} text-start`} aria-describedby="err-imageUrl" />
          <FieldError errors={errors} name="imageUrl" />
        </div>
        <div>
          <label htmlFor="svc-base" className="mb-1.5 block text-sm font-semibold text-ink">السعر الأساسي للوحدة (بالدولار)</label>
          <input id="svc-base" dir="ltr" inputMode="decimal" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} disabled={pending} className={`${inputCls} tabular-nums text-start`} aria-describedby="err-basePriceCents" />
          <FieldError errors={errors} name="basePriceCents" />
        </div>
        <div>
          <label htmlFor="svc-max" className="mb-1.5 block text-sm font-semibold text-ink">الحد الأقصى للوحدات</label>
          <input id="svc-max" dir="ltr" inputMode="numeric" value={maxUnits} onChange={(e) => setMaxUnits(e.target.value)} disabled={pending} className={`${inputCls} tabular-nums text-start`} aria-describedby="err-maxUnits" />
          <FieldError errors={errors} name="maxUnits" />
        </div>
      </div>

      <fieldset className="space-y-3 rounded-xl bg-surface-subtle p-4">
        <legend className="px-1 text-sm font-bold text-ink">شرائح خصم الجملة</legend>
        <p className="text-xs text-ink-muted">كلما زادت الوحدات المحجوزة في الجمعية انخفض سعر الوحدة للجميع. الكميات تتصاعد والأسعار تنخفض.</p>
        {tiers.map((row, i) => (
          <div key={row.key} className="grid grid-cols-[1fr_1fr_auto] items-start gap-2">
            <div>
              <label htmlFor={`tier-min-${row.key}`} className="mb-1 block text-xs font-medium text-ink-muted">من كمية</label>
              <input id={`tier-min-${row.key}`} dir="ltr" inputMode="numeric" value={row.minUnits} onChange={(e) => updateTier(row.key, { minUnits: e.target.value })} disabled={pending} className={`${inputCls} tabular-nums text-start`} />
              <FieldError errors={errors} name={`tiers.${i}.minUnits`} />
            </div>
            <div>
              <label htmlFor={`tier-price-${row.key}`} className="mb-1 block text-xs font-medium text-ink-muted">سعر الوحدة ($)</label>
              <input id={`tier-price-${row.key}`} dir="ltr" inputMode="decimal" value={row.price} onChange={(e) => updateTier(row.key, { price: e.target.value })} disabled={pending} className={`${inputCls} tabular-nums text-start`} />
              <FieldError errors={errors} name={`tiers.${i}.priceCents`} />
            </div>
            <button
              type="button"
              onClick={() => setTiers((rows) => rows.filter((r) => r.key !== row.key))}
              disabled={pending || tiers.length <= 1}
              aria-label={`حذف الشريحة ${i + 1}`}
              className="pressable mt-6 rounded-lg p-2.5 text-danger hover:bg-surface disabled:opacity-40"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
        <FieldError errors={errors} name="tiers" />
        <button
          type="button"
          onClick={() => {
            setTiers((rows) => [...rows, { key: nextKey, minUnits: "", price: "" }]);
            setNextKey((k) => k + 1);
          }}
          disabled={pending || tiers.length >= MAX_TIERS}
          className="pressable inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
          إضافة شريحة
        </button>
      </fieldset>

      <div className="flex items-center gap-2">
        <input id="svc-active" type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} disabled={pending} className="size-4 accent-brand" />
        <label htmlFor="svc-active" className="text-sm font-medium text-ink">العرض فعّال ويظهر للجيران عند فتح جمعية</label>
      </div>

      {formError !== null && (
        <p role="alert" className="text-sm font-medium text-danger">{formError}</p>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:opacity-60">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {pending ? "جارٍ الحفظ…" : "حفظ العرض"}
        </button>
        <button type="button" onClick={onCancel} disabled={pending} className="pressable rounded-xl border border-border px-5 py-3 text-sm font-semibold text-ink hover:bg-surface-subtle">
          إلغاء
        </button>
      </div>
    </form>
  );
}
