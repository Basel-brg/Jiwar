"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import {
  POOL_STATUSES,
  adminPoolDetailResponseSchema,
  adminPoolStatusResponseSchema,
  adminPoolTiersResponseSchema,
  validateTiers,
} from "@/features/admin/schemas";
import { getAllowedNextStatuses } from "@/features/admin/pool-status-transitions";
import type { PoolDetail, PoolStatusValue } from "@/features/admin/types";
import { adminDelete, adminGet, adminPatch, adminPut, firstFieldError } from "./admin-client";
import {
  ConfirmDialog,
  Drawer,
  ErrorState,
  Field,
  GhostButton,
  LoadingRows,
  POOL_STATUS_LABELS,
  PoolStatusBadge,
  PrimaryButton,
  centsToDollars,
  dollarsToCents,
  formatDate,
  inputClass,
  toLocalInput,
  type ConfirmConfig,
} from "./shared";
import {
  PoolFormFields,
  TiersEditor,
  rowsFromTiers,
  tiersFromRows,
  type PoolFormState,
  type TierRow,
} from "./PoolForm";

function formFromDetail(d: PoolDetail): PoolFormState {
  return {
    title: d.title,
    description: d.description,
    category: d.category,
    unitLabel: d.unitLabel,
    imageUrl: d.imageUrl,
    city: d.city,
    neighborhood: d.neighborhood,
    pickupPoint: d.pickupPoint,
    pickupWindow: d.pickupWindow ?? "",
    basePrice: centsToDollars(d.basePriceCents),
    maxUnits: String(d.maxUnits),
    expiresAt: toLocalInput(d.expiresAt),
  };
}

function isStatus(v: string): v is PoolStatusValue {
  return POOL_STATUSES.some((s) => s === v);
}

export function PoolDrawer({
  id,
  onClose,
  onChanged,
  onDeleted,
}: {
  id: string;
  onClose: () => void;
  onChanged: (message: string | null) => void;
  onDeleted: () => void;
}) {
  const [detail, setDetail] = useState<PoolDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState<PoolFormState | null>(null);
  const [rows, setRows] = useState<TierRow[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [tierMsg, setTierMsg] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [savingTiers, setSavingTiers] = useState(false);
  const [nextStatus, setNextStatus] = useState<PoolStatusValue | "">("");
  const [statusNote, setStatusNote] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmConfig | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    void adminGet(`/api/v1/admin/pools/${id}`, adminPoolDetailResponseSchema, {
      signal: controller.signal,
    }).then((res) => {
      if (controller.signal.aborted) return;
      if (res.ok) {
        setDetail(res.data.pool);
        setForm(formFromDetail(res.data.pool));
        setRows(rowsFromTiers(res.data.pool.tiers));
      } else setError(res.error);
    });
    return () => controller.abort();
  }, [id, reloadKey]);

  const refresh = (): void => setReloadKey((k) => k + 1);

  async function saveForm(): Promise<void> {
    if (detail === null || form === null || savingForm) return;
    const base = formFromDetail(detail);
    const body: Record<string, unknown> = {};
    const textKeys = ["title", "description", "category", "unitLabel", "imageUrl", "city", "neighborhood", "pickupPoint"] as const;
    for (const k of textKeys) {
      if (form[k] !== base[k]) body[k] = form[k];
    }
    if (form.pickupWindow !== base.pickupWindow) {
      body.pickupWindow = form.pickupWindow.trim().length === 0 ? null : form.pickupWindow;
    }
    if (form.basePrice !== base.basePrice) {
      const cents = dollarsToCents(form.basePrice);
      if (cents === null) return setFormMsg("السعر الأساسي غير صالح");
      body.basePriceCents = cents;
    }
    if (form.maxUnits !== base.maxUnits) {
      const n = Number.parseInt(form.maxUnits, 10);
      if (!Number.isInteger(n) || n < 1) return setFormMsg("الحد الأقصى غير صالح");
      body.maxUnits = n;
    }
    if (form.expiresAt !== base.expiresAt) {
      const d = new Date(form.expiresAt);
      if (Number.isNaN(d.getTime())) return setFormMsg("تاريخ الانتهاء غير صالح");
      body.expiresAt = d.toISOString();
    }
    if (Object.keys(body).length === 0) return setFormMsg("لا تغييرات للحفظ");
    setSavingForm(true);
    setFormMsg(null);
    setFieldErrors({});
    const res = await adminPatch(
      `/api/v1/admin/pools/${id}`,
      body,
      adminPoolDetailResponseSchema
    );
    setSavingForm(false);
    if (res.ok) {
      setFormMsg(null);
      onChanged("تم حفظ تعديلات الجمعية");
      refresh();
    } else {
      setFieldErrors(res.fieldErrors);
      setFormMsg(firstFieldError(res));
    }
  }

  async function saveTiers(): Promise<void> {
    if (detail === null || savingTiers) return;
    const tiers = tiersFromRows(rows);
    if (tiers === null) return setTierMsg("أكمل حقول الشرائح أو احذف الفارغ منها");
    const issue = validateTiers(tiers, detail.basePriceCents, detail.maxUnits);
    if (issue !== null) return setTierMsg(issue);
    setSavingTiers(true);
    setTierMsg(null);
    const res = await adminPut(
      `/api/v1/admin/pools/${id}/tiers`,
      { tiers },
      adminPoolTiersResponseSchema
    );
    setSavingTiers(false);
    if (res.ok) {
      onChanged("تم تحديث الشرائح");
      refresh();
    } else setTierMsg(firstFieldError(res));
  }

  async function changeStatus(): Promise<void> {
    if (nextStatus === "" || savingStatus) return;
    setSavingStatus(true);
    setStatusMsg(null);
    const res = await adminPatch(
      `/api/v1/admin/pools/${id}/status`,
      { toStatus: nextStatus, note: statusNote },
      adminPoolStatusResponseSchema
    );
    setSavingStatus(false);
    if (res.ok) {
      setNextStatus("");
      setStatusNote("");
      onChanged("تم تغيير الحالة");
      refresh();
    } else setStatusMsg(firstFieldError(res));
  }

  function askCancel(participationId: string, name: string): void {
    setConfirm({
      title: "إلغاء المشاركة",
      description: `سيتم حذف مشاركة «${name}» وإعادة وحداتها للجمعية. لا يمكن التراجع.`,
      confirmLabel: "إلغاء المشاركة",
      danger: true,
      onConfirm: async () => {
        const res = await adminDelete(`/api/v1/admin/participations/${participationId}`);
        if (!res.ok) return res.error;
        onChanged("أُلغيت المشاركة وأُعيدت الوحدات");
        refresh();
        return null;
      },
    });
  }

  function askDelete(title: string): void {
    setConfirm({
      title: "حذف الجمعية نهائياً",
      description: "ستُحذف الجمعية مع شرائحها وسجلها الزمني. لا يمكن حذف جمعية فيها مشاركات جيران. لا يمكن التراجع.",
      confirmLabel: "حذف نهائي",
      danger: true,
      typedPhrase: title,
      onConfirm: async () => {
        const res = await adminDelete(`/api/v1/admin/pools/${id}`);
        if (!res.ok) return res.error;
        onDeleted();
        return null;
      },
    });
  }

  const allowedNext: PoolStatusValue[] =
    detail === null
      ? []
      : getAllowedNextStatuses({
          status: detail.status,
          claimedUnits: detail.claimedUnits,
          maxUnits: detail.maxUnits,
          expiresAt: new Date(detail.expiresAt),
        });

  return (
    <Drawer title={detail === null ? "تفاصيل الجمعية" : detail.title} onClose={onClose}>
      {error !== null && <ErrorState message={error} onRetry={refresh} />}
      {error === null && detail === null && <LoadingRows rows={5} />}
      {detail !== null && form !== null && (
        <>
          <section className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <PoolStatusBadge status={detail.status} />
            <span className="tabular-nums text-ink-muted">
              {detail.claimedUnits}/{detail.maxUnits} وحدة محجوزة
            </span>
            <span className="text-ink-muted">المورّد: {detail.supplierName}</span>
            <span className="font-mono text-xs text-ink-muted" dir="ltr">
              {detail.slug}
            </span>
          </section>

          <form
            className="space-y-4"
            aria-labelledby="edit-heading"
            onSubmit={(e) => {
              e.preventDefault();
              void saveForm();
            }}
          >
            <h3 id="edit-heading" className="text-sm font-bold text-ink">
              بيانات الجمعية
            </h3>
            <PoolFormFields idPrefix="edit" value={form} onChange={setForm} errors={fieldErrors} priceLocked={detail.claimedUnits > 0} />
            {formMsg !== null && (
              <p className="text-sm text-danger" role="alert">
                {formMsg}
              </p>
            )}
            <PrimaryButton type="submit" pending={savingForm}>
              حفظ التعديلات
            </PrimaryButton>
          </form>

          <section className="space-y-3 border-t border-border pt-5" aria-labelledby="tiers-heading">
            <h3 id="tiers-heading" className="text-sm font-bold text-ink">
              شرائح التسعير
            </h3>
            {detail.claimedUnits > 0 && (
              <p className="text-sm text-ink-muted">
                الشرائح مقفلة لأن جيراناً انضموا إلى الجمعية بالأسعار الحالية.
              </p>
            )}
            <TiersEditor idPrefix="edit-tier" rows={rows} onChange={setRows} disabled={savingTiers || detail.claimedUnits > 0} />
            {tierMsg !== null && (
              <p className="text-sm text-danger" role="alert">
                {tierMsg}
              </p>
            )}
            <PrimaryButton pending={savingTiers} disabled={detail.claimedUnits > 0} onClick={() => void saveTiers()}>
              حفظ الشرائح
            </PrimaryButton>
          </section>

          <section className="space-y-3 border-t border-border pt-5" aria-labelledby="status-heading">
            <h3 id="status-heading" className="text-sm font-bold text-ink">
              نقل الحالة
            </h3>
            <div className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
              <Field id="status-to" label="الحالة الجديدة">
                <select
                  id="status-to"
                  className={inputClass}
                  value={nextStatus}
                  onChange={(e) => setNextStatus(isStatus(e.target.value) ? e.target.value : "")}
                >
                  <option value="">{allowedNext.length === 0 ? "لا انتقالات متاحة" : "اختر…"}</option>
                  {allowedNext.map((s) => (
                    <option key={s} value={s}>
                      {POOL_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="status-note" label="ملاحظة للسجل الزمني">
                <input id="status-note" className={inputClass} value={statusNote} maxLength={300} onChange={(e) => setStatusNote(e.target.value)} />
              </Field>
              <PrimaryButton
                pending={savingStatus}
                disabled={nextStatus === "" || statusNote.trim().length === 0}
                onClick={() => void changeStatus()}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                نقل
              </PrimaryButton>
            </div>
            {statusMsg !== null && (
              <p className="text-sm text-danger" role="alert">
                {statusMsg}
              </p>
            )}
            <ol className="space-y-2 border-s border-border ps-4">
              {detail.statusLogs.map((l) => (
                <li key={l.id} className="text-sm">
                  <span className="font-semibold text-ink">
                    {l.fromStatus === null ? "إنشاء" : POOL_STATUS_LABELS[l.fromStatus]} ← {POOL_STATUS_LABELS[l.toStatus]}
                  </span>
                  <span className="ms-2 text-xs tabular-nums text-ink-muted">{formatDate(l.createdAt)}</span>
                  <p className="text-ink-muted">{l.note}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="space-y-3 border-t border-border pt-5" aria-labelledby="parts-heading">
            <h3 id="parts-heading" className="text-sm font-bold text-ink">
              المشاركون ({detail.participations.length})
            </h3>
            {detail.participations.length === 0 && <p className="text-sm text-ink-muted">لا توجد مشاركات بعد.</p>}
            {detail.participations.length > 0 && (
              <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
                {detail.participations.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm">
                    <span className="font-semibold text-ink">{p.neighborName}</span>
                    <span className="tabular-nums text-ink-muted" dir="ltr">
                      {p.phone}
                    </span>
                    <span className="tabular-nums text-ink-muted">
                      {p.units} وحدة
                    </span>
                    <span className="font-mono text-xs tabular-nums text-ink">{p.pickupCode}</span>
                    <span className={`text-xs font-semibold ${p.isPickedUp ? "text-success" : "text-ink-muted"}`}>
                      {p.isPickedUp ? "تم الاستلام" : "بانتظار الاستلام"}
                    </span>
                    {!p.isPickedUp && (
                      <button
                        type="button"
                        onClick={() => askCancel(p.id, p.neighborName)}
                        className="pressable ms-auto text-xs font-semibold text-danger hover:underline"
                      >
                        إلغاء المشاركة
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border-t border-border pt-5">
            <GhostButton
              danger
              disabled={detail.participations.length > 0}
              onClick={() => askDelete(detail.title)}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              حذف الجمعية
            </GhostButton>
            {detail.participations.length > 0 && (
              <p className="mt-2 text-xs text-ink-muted">
                لا يمكن حذف جمعية فيها مشاركات. ألغِ المشاركات أولاً أو انقلها إلى حالة «منتهية».
              </p>
            )}
          </section>
        </>
      )}
      {confirm !== null && <ConfirmDialog config={confirm} onClose={() => setConfirm(null)} />}
    </Drawer>
  );
}
