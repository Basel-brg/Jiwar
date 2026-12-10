"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import {
  POOL_STATUSES,
  adminPoolCreatedResponseSchema,
  adminPoolsListResponseSchema,
  adminServicesResponseSchema,
  validateTiers,
} from "@/features/admin/schemas";
import type { PoolListItem, PoolStatusValue, ServiceOption } from "@/features/admin/types";
import { adminGet, adminPost, firstFieldError } from "./admin-client";
import {
  CATEGORY_LABELS,
  Drawer,
  EmptyState,
  ErrorState,
  Field,
  LoadingRows,
  POOL_STATUS_LABELS,
  PoolStatusBadge,
  PrimaryButton,
  ToastView,
  buildQuery,
  dollarsToCents,
  formatDate,
  inputClass,
  centsToDollars,
  toLocalInput,
  useToast,
} from "./shared";
import {
  PoolFormFields,
  TiersEditor,
  rowsFromTiers,
  tiersFromRows,
  type PoolFormState,
  type TierRow,
} from "./PoolForm";
import { PoolDrawer } from "./PoolDrawer";

function toStatus(raw: string | undefined): PoolStatusValue | "" {
  const found = POOL_STATUSES.find((s) => s === raw);
  return found ?? "";
}

export function PoolsPanel({
  initialQuery,
  initialStatus,
  initialCity,
  initialSelected,
}: {
  initialQuery: string;
  initialStatus: string | undefined;
  initialCity: string;
  initialSelected: string | undefined;
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [debouncedQ, setDebouncedQ] = useState(initialQuery);
  const [status, setStatus] = useState<PoolStatusValue | "">(toStatus(initialStatus));
  const [city, setCity] = useState(initialCity);
  const [debouncedCity, setDebouncedCity] = useState(initialCity);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelected ?? null);
  const [creating, setCreating] = useState(false);
  const [items, setItems] = useState<PoolListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const { toast, show } = useToast();

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQ(q.trim());
      setDebouncedCity(city.trim());
    }, 300);
    return () => window.clearTimeout(t);
  }, [q, city]);

  useEffect(() => {
    router.replace(
      `/admin${buildQuery({
        tab: "pools",
        q: debouncedQ,
        status: status === "" ? undefined : status,
        city: debouncedCity,
        pool: selectedId ?? undefined,
      })}`,
      { scroll: false }
    );
  }, [debouncedQ, status, debouncedCity, selectedId, router]);

  useEffect(() => {
    const controller = new AbortController();
    setItems(null);
    setError(null);
    const qs = buildQuery({ q: debouncedQ, status: status === "" ? undefined : status, city: debouncedCity });
    void adminGet(`/api/v1/admin/pools${qs}`, adminPoolsListResponseSchema, {
      signal: controller.signal,
    }).then((res) => {
      if (controller.signal.aborted) return;
      if (res.ok) setItems(res.data.pools);
      else setError(res.error);
    });
    return () => controller.abort();
  }, [debouncedQ, status, debouncedCity, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return (
    <section aria-labelledby="pools-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="pools-heading" className="font-display text-lg font-bold text-ink">
          الجمعيات
        </h2>
        <PrimaryButton onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          جمعية جديدة
        </PrimaryButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <Field id="pool-search" label="بحث بالعنوان أو الحي">
          <div className="relative">
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-ink-muted" aria-hidden="true" />
            <input id="pool-search" type="search" className={`${inputClass} ps-9`} value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} />
          </div>
        </Field>
        <Field id="pool-status" label="الحالة">
          <select
            id="pool-status"
            className={inputClass}
            value={status}
            onChange={(e) => setStatus(toStatus(e.target.value))}
          >
            <option value="">الكل</option>
            {POOL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {POOL_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="pool-city" label="المدينة">
          <input id="pool-city" className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} />
        </Field>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        {error !== null && <ErrorState message={error} onRetry={reload} />}
        {error === null && items === null && <LoadingRows />}
        {error === null && items !== null && items.length === 0 && <EmptyState message="لا توجد جمعيات مطابقة." />}
        {error === null && items !== null && items.length > 0 && (
          <ul className="divide-y divide-border">
            {items.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className="grid w-full gap-x-6 gap-y-1 px-4 py-3 text-start hover:bg-surface-subtle sm:grid-cols-[1.6fr_1fr_1fr_auto]"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{p.title}</span>
                    <PoolStatusBadge status={p.status} />
                  </span>
                  <span className="text-sm text-ink-muted">
                    {p.city} · {p.neighborhood}
                    <span className="block text-xs">{p.supplierName} · {CATEGORY_LABELS[p.category]}</span>
                  </span>
                  <span className="text-sm tabular-nums text-ink-muted">
                    {p.claimedUnits}/{p.maxUnits} وحدة
                    <span className="block text-xs">
                      {formatUsdFromCents(p.activePriceCents)}
                      {p.activePriceCents < p.basePriceCents && ` (من ${formatUsdFromCents(p.basePriceCents)})`}
                    </span>
                  </span>
                  <span className="text-xs tabular-nums text-ink-muted">ينتهي {formatDate(p.expiresAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedId !== null && (
        <PoolDrawer
          id={selectedId}
          onClose={() => setSelectedId(null)}
          onChanged={(msg) => {
            if (msg !== null) show("success", msg);
            reload();
          }}
          onDeleted={() => {
            setSelectedId(null);
            show("success", "تم حذف الجمعية");
            reload();
          }}
        />
      )}
      {creating && (
        <CreatePoolDrawer
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            show("success", "تم إنشاء الجمعية");
            reload();
            setSelectedId(id);
          }}
        />
      )}
      <ToastView toast={toast} />
    </section>
  );
}

function CreatePoolDrawer({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [services, setServices] = useState<ServiceOption[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [serviceId, setServiceId] = useState("");
  const [form, setForm] = useState<PoolFormState | null>(null);
  const [rows, setRows] = useState<TierRow[]>([]);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    const controller = new AbortController();
    setServices(null);
    setLoadError(null);
    void adminGet("/api/v1/admin/services?active=1", adminServicesResponseSchema, {
      signal: controller.signal,
    }).then((res) => {
      if (controller.signal.aborted) return;
      if (res.ok) setServices(res.data.services);
      else setLoadError(res.error);
    });
    return () => controller.abort();
  }, [reloadKey]);

  function pickService(id: string): void {
    setServiceId(id);
    setFormError(null);
    setFieldErrors({});
    const svc = services?.find((s) => s.id === id);
    if (svc === undefined) {
      setForm(null);
      setRows([]);
      return;
    }
    const inAWeek = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    setForm({
      title: svc.title,
      description: svc.description,
      category: svc.category,
      unitLabel: svc.unitLabel,
      imageUrl: svc.imageUrl,
      city: "",
      neighborhood: "",
      pickupPoint: "",
      pickupWindow: "",
      basePrice: centsToDollars(svc.basePriceCents),
      maxUnits: String(svc.maxUnits),
      expiresAt: toLocalInput(inAWeek),
    });
    setRows(rowsFromTiers(svc.tiers));
  }

  async function submit(): Promise<void> {
    if (pending || form === null) return;
    const basePriceCents = dollarsToCents(form.basePrice);
    const maxUnits = Number.parseInt(form.maxUnits, 10);
    const tiers = tiersFromRows(rows);
    if (basePriceCents === null || !Number.isInteger(maxUnits) || maxUnits < 1) {
      setFormError("تحقق من السعر الأساسي والحد الأقصى");
      return;
    }
    if (tiers === null) {
      setFormError("أكمل حقول الشرائح أو احذف الفارغ منها");
      return;
    }
    const tierIssue = validateTiers(tiers, basePriceCents, maxUnits);
    if (tierIssue !== null) {
      setFormError(tierIssue);
      return;
    }
    const expires = new Date(form.expiresAt);
    if (Number.isNaN(expires.getTime())) {
      setFormError("تاريخ الانتهاء غير صالح");
      return;
    }
    setPending(true);
    setFormError(null);
    setFieldErrors({});
    const res = await adminPost(
      "/api/v1/admin/pools",
      {
        serviceId,
        title: form.title,
        description: form.description,
        category: form.category,
        unitLabel: form.unitLabel,
        imageUrl: form.imageUrl,
        basePriceCents,
        maxUnits,
        tiers,
        city: form.city,
        neighborhood: form.neighborhood,
        pickupPoint: form.pickupPoint,
        ...(form.pickupWindow.trim().length > 0 ? { pickupWindow: form.pickupWindow } : {}),
        expiresAt: expires.toISOString(),
      },
      adminPoolCreatedResponseSchema
    );
    setPending(false);
    if (res.ok) {
      onCreated(res.data.pool.id);
      return;
    }
    setFieldErrors(res.fieldErrors);
    setFormError(firstFieldError(res));
  }

  return (
    <Drawer title="إنشاء جمعية جديدة" onClose={onClose}>
      {loadError !== null && <ErrorState message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}
      {loadError === null && services === null && <LoadingRows rows={3} />}
      {services !== null && services.length === 0 && (
        <EmptyState message="لا توجد خدمات نشطة لمورّدين موثّقين. وثّق مورّداً وأضف خدمة أولاً." />
      )}
      {services !== null && services.length > 0 && (
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Field id="create-service" label="الخدمة (من كتالوج مورّد موثّق)">
            <select id="create-service" className={inputClass} value={serviceId} onChange={(e) => pickService(e.target.value)}>
              <option value="">اختر خدمة…</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.supplierName} — {s.title}
                </option>
              ))}
            </select>
          </Field>
          {form !== null && (
            <>
              <PoolFormFields idPrefix="create" value={form} onChange={setForm} errors={fieldErrors} />
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-ink">شرائح التسعير</h3>
                <TiersEditor idPrefix="create-tier" rows={rows} onChange={setRows} disabled={pending} />
              </div>
              {formError !== null && (
                <p className="text-sm text-danger" role="alert">
                  {formError}
                </p>
              )}
              <PrimaryButton type="submit" pending={pending}>
                إنشاء الجمعية
              </PrimaryButton>
            </>
          )}
        </form>
      )}
    </Drawer>
  );
}
