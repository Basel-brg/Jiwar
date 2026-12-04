"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Download, ExternalLink, FileText, Ban, RotateCcw, ShieldCheck, XCircle } from "lucide-react";
import { dataUrlToBlob } from "@/lib/data-url";
import { DOC_TYPE_LABELS } from "@/features/suppliers/schemas";
import {
  adminSupplierDetailResponseSchema,
  adminSuppliersListResponseSchema,
  adminVerificationResponseSchema,
} from "@/features/admin/schemas";
import type { SupplierDetail, SupplierListItem, SupplierStatusValue } from "@/features/admin/types";
import { adminGet, adminPatch } from "./admin-client";
import {
  ConfirmDialog,
  Drawer,
  EmptyState,
  ErrorState,
  GhostButton,
  LoadingRows,
  PrimaryButton,
  SupplierStatusBadge,
  SUPPLIER_STATUS_LABELS,
  ToastView,
  buildQuery,
  formatDate,
  useToast,
  type ConfirmConfig,
} from "./shared";

type Filter = SupplierStatusValue | "ALL";
const FILTERS: readonly Filter[] = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED", "ALL"];

function toFilter(raw: string | undefined): Filter {
  const found = FILTERS.find((f) => f === raw);
  return found ?? "PENDING";
}

type VerificationAction = "APPROVE" | "REJECT" | "SUSPEND" | "REINSTATE";

export function SuppliersPanel({
  initialStatus,
  initialSelected,
}: {
  initialStatus: string | undefined;
  initialSelected: string | undefined;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>(toFilter(initialStatus));
  const [selectedId, setSelectedId] = useState<string | null>(initialSelected ?? null);
  const [items, setItems] = useState<SupplierListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const { toast, show } = useToast();

  useEffect(() => {
    const controller = new AbortController();
    setItems(null);
    setError(null);
    void adminGet(`/api/v1/admin/suppliers?status=${filter}`, adminSuppliersListResponseSchema, {
      signal: controller.signal,
    }).then((res) => {
      if (controller.signal.aborted) return;
      if (res.ok) setItems(res.data.suppliers);
      else setError(res.error);
    });
    return () => controller.abort();
  }, [filter, reloadKey]);

  function syncUrl(nextFilter: Filter, nextSelected: string | null): void {
    router.replace(
      `/admin${buildQuery({
        tab: "suppliers",
        status: nextFilter === "PENDING" ? undefined : nextFilter,
        supplier: nextSelected ?? undefined,
      })}`,
      { scroll: false }
    );
  }

  function changeFilter(next: Filter): void {
    setFilter(next);
    syncUrl(next, selectedId);
  }

  function select(id: string | null): void {
    setSelectedId(id);
    syncUrl(filter, id);
  }

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return (
    <section aria-labelledby="suppliers-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="suppliers-heading" className="font-display text-lg font-bold text-ink">
          طابور توثيق المورّدين
        </h2>
        <div role="group" aria-label="تصفية حسب الحالة" className="flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => changeFilter(f)}
              className={`pressable rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                filter === f
                  ? "border-brand bg-brand text-canvas"
                  : "border-border bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              {f === "ALL" ? "الكل" : SUPPLIER_STATUS_LABELS[f]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        {error !== null && <ErrorState message={error} onRetry={reload} />}
        {error === null && items === null && <LoadingRows />}
        {error === null && items !== null && items.length === 0 && (
          <EmptyState message="لا يوجد مورّدون في هذه الحالة." />
        )}
        {error === null && items !== null && items.length > 0 && (
          <ul className="divide-y divide-border">
            {items.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => select(s.id)}
                  className="grid w-full gap-x-6 gap-y-1 px-4 py-3 text-start hover:bg-surface-subtle sm:grid-cols-[1.4fr_1fr_1fr_auto]"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{s.companyName}</span>
                    <SupplierStatusBadge status={s.verificationStatus} />
                  </span>
                  <span className="text-sm text-ink-muted">
                    {s.contactName} · <bdi className="tabular-nums" dir="ltr">{s.phone}</bdi>
                  </span>
                  <span className="text-sm text-ink-muted">{s.citiesCovered.join("، ")}</span>
                  <span className="text-sm tabular-nums text-ink-muted">
                    {s.documentsCount} مستند · {formatDate(s.createdAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedId !== null && (
        <SupplierDrawer
          id={selectedId}
          onClose={() => select(null)}
          onChanged={(msg) => {
            show("success", msg);
            reload();
          }}
        />
      )}
      <ToastView toast={toast} />
    </section>
  );
}

const BLOB_URL_REVOKE_DELAY_MS = 60_000;

function fileExtension(mime: string): string {
  if (mime === "application/pdf") return "pdf";
  if (mime === "image/png") return "png";
  return "jpg";
}

function DocumentPreview({ doc }: { doc: SupplierDetail["documents"][number] }) {
  const isPdf = doc.mimeType === "application/pdf";
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [openFailed, setOpenFailed] = useState(false);

  // Object URL for inline preview + download; revoked when the document changes or unmounts.
  useEffect(() => {
    const blob = dataUrlToBlob(doc.fileDataUrl);
    if (blob === null) {
      setBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [doc.fileDataUrl]);

  // Chrome blocks top-level navigation to data: URLs, so open via a short-lived blob URL.
  function openInNewTab(): void {
    const blob = dataUrlToBlob(doc.fileDataUrl);
    if (blob === null) {
      setOpenFailed(true);
      return;
    }
    const url = URL.createObjectURL(blob);
    // No "noopener" feature here: with it, window.open always returns null and we could not
    // detect a blocked popup. Detach the opener manually instead.
    const opened = window.open(url, "_blank");
    if (opened !== null) opened.opener = null;
    setOpenFailed(opened === null);
    window.setTimeout(() => URL.revokeObjectURL(url), BLOB_URL_REVOKE_DELAY_MS);
  }

  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-surface">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          <FileText className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          {DOC_TYPE_LABELS[doc.docType]} — {doc.title}
        </span>
        <span className="flex items-center gap-3 text-xs tabular-nums text-ink-muted">
          {Math.max(1, Math.round(doc.fileSizeBytes / 1024))} ك.ب
          <button
            type="button"
            onClick={openInNewTab}
            className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            فتح في نافذة جديدة
          </button>
          {blobUrl !== null && (
            <a
              href={blobUrl}
              download={`${doc.title}.${fileExtension(doc.mimeType)}`}
              className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              تنزيل
            </a>
          )}
        </span>
      </figcaption>
      {openFailed && (
        <p role="alert" className="border-b border-border px-3 py-2 text-xs font-medium text-danger">
          تعذّر فتح الملف، تأكد من السماح بالنوافذ المنبثقة أو استخدم زر التنزيل.
        </p>
      )}
      {blobUrl === null ? (
        <p className="px-3 py-6 text-center text-sm text-ink-muted">تعذّر عرض هذا الملف.</p>
      ) : isPdf ? (
        <iframe
          src={blobUrl}
          title={doc.title}
          className="h-96 w-full bg-surface-subtle"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={blobUrl}
          alt={`${DOC_TYPE_LABELS[doc.docType]} — ${doc.title}`}
          className="h-96 w-full bg-surface-subtle object-contain"
        />
      )}
    </figure>
  );
}

function SupplierDrawer({
  id,
  onClose,
  onChanged,
}: {
  id: string;
  onClose: () => void;
  onChanged: (message: string) => void;
}) {
  const [detail, setDetail] = useState<SupplierDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [confirm, setConfirm] = useState<ConfirmConfig | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setDetail(null);
    setError(null);
    void adminGet(`/api/v1/admin/suppliers/${id}`, adminSupplierDetailResponseSchema, {
      signal: controller.signal,
    }).then((res) => {
      if (controller.signal.aborted) return;
      if (res.ok) setDetail(res.data.supplier);
      else setError(res.error);
    });
    return () => controller.abort();
  }, [id, reloadKey]);

  async function run(action: VerificationAction, reason: string, done: string): Promise<string | null> {
    const res = await adminPatch(
      `/api/v1/admin/suppliers/${id}/verification`,
      reason.length > 0 ? { action, reason } : { action },
      adminVerificationResponseSchema
    );
    if (!res.ok) return res.error;
    onChanged(done);
    setReloadKey((k) => k + 1);
    return null;
  }

  async function approve(): Promise<void> {
    if (pending) return;
    setPending(true);
    const err = await run("APPROVE", "", "تم توثيق المورّد");
    setPending(false);
    if (err !== null) setError(err);
  }

  return (
    <Drawer title={detail === null ? "تفاصيل المورّد" : detail.companyName} onClose={onClose}>
      {error !== null && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
      {error === null && detail === null && <LoadingRows rows={4} />}
      {detail !== null && (
        <>
          <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <SupplierStatusBadge status={detail.verificationStatus} />
              {detail.verifiedAt !== null && (
                <span className="text-xs tabular-nums text-ink-muted">
                  وُثّق في {formatDate(detail.verifiedAt)}
                </span>
              )}
            </div>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-ink-muted">المسؤول</dt>
                <dd className="text-ink">{detail.contactName}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">الهاتف</dt>
                <dd className="tabular-nums text-ink" dir="ltr">
                  {detail.phone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">البريد</dt>
                <dd className="text-ink" dir="ltr">
                  {detail.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">المدن المغطاة</dt>
                <dd className="text-ink">{detail.citiesCovered.join("، ")}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-ink-muted">نبذة</dt>
                <dd className="leading-relaxed text-ink">{detail.bio}</dd>
              </div>
              {detail.rejectionReason !== null && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-ink-muted">السبب المسجّل</dt>
                  <dd className="text-danger">{detail.rejectionReason}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="space-y-3" aria-labelledby="docs-heading">
            <h3 id="docs-heading" className="text-sm font-bold text-ink">
              المستندات القانونية ({detail.documents.length})
            </h3>
            {detail.documents.length === 0 && (
              <p className="text-sm text-ink-muted">لم يرفع المورّد أي مستند بعد.</p>
            )}
            {detail.documents.map((d) => (
              <DocumentPreview key={d.id} doc={d} />
            ))}
          </section>

          <section className="sticky bottom-0 -mx-5 flex flex-wrap gap-2 border-t border-border bg-canvas px-5 py-3">
            {(detail.verificationStatus === "PENDING" || detail.verificationStatus === "REJECTED") && (
              <PrimaryButton pending={pending} onClick={() => void approve()}>
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                قبول وتوثيق
              </PrimaryButton>
            )}
            {(detail.verificationStatus === "PENDING" || detail.verificationStatus === "APPROVED") && (
              <GhostButton
                danger
                onClick={() =>
                  setConfirm({
                    title: "رفض المورّد",
                    description: "سيرى المورّد سبب الرفض ويستطيع رفع مستند محدّث.",
                    confirmLabel: "رفض الطلب",
                    danger: true,
                    reason: { label: "سبب الرفض (5 أحرف على الأقل)", minLength: 5, required: true },
                    onConfirm: (reason) => run("REJECT", reason, "تم رفض المورّد"),
                  })
                }
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                رفض
              </GhostButton>
            )}
            {detail.verificationStatus === "APPROVED" && (
              <GhostButton
                danger
                onClick={() =>
                  setConfirm({
                    title: "تجميد المورّد",
                    description: "لن يستطيع المورّد تعديل كتالوجه ولن يظهر للعامة.",
                    confirmLabel: "تجميد",
                    danger: true,
                    reason: { label: "سبب التجميد (اختياري)", minLength: 1, required: false },
                    onConfirm: (reason) => run("SUSPEND", reason, "تم تجميد المورّد"),
                  })
                }
              >
                <Ban className="h-4 w-4" aria-hidden="true" />
                تجميد
              </GhostButton>
            )}
            {detail.verificationStatus === "SUSPENDED" && (
              <GhostButton
                onClick={() =>
                  setConfirm({
                    title: "إعادة تفعيل المورّد",
                    description: "سيعود المورّد موثّقاً ويمكنه إدارة كتالوجه وجمعياته.",
                    confirmLabel: "إعادة التفعيل",
                    onConfirm: () => run("REINSTATE", "", "أُعيد تفعيل المورّد"),
                  })
                }
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                إعادة تفعيل
              </GhostButton>
            )}
            {detail.verificationStatus === "REJECTED" && (
              <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                يمكن توثيقه إن صحّح المستندات
              </span>
            )}
          </section>
        </>
      )}
      {confirm !== null && <ConfirmDialog config={confirm} onClose={() => setConfirm(null)} />}
    </Drawer>
  );
}
