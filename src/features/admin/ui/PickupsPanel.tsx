"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Search, TicketCheck } from "lucide-react";
import { adminPickupLookupResponseSchema } from "@/features/admin/schemas";
import type { PickupLookupResult } from "@/features/admin/types";
import {
  PICKUP_CODE_FORMAT_MESSAGE,
  isValidPickupCode,
  normalizePickupCode,
} from "@/lib/pickup-code-format";
import { adminDelete, adminGet, adminPost, firstFieldError } from "./admin-client";
import {
  ConfirmDialog,
  Field,
  GhostButton,
  PoolStatusBadge,
  PrimaryButton,
  ToastView,
  buildQuery,
  formatDate,
  inputClass,
  useToast,
  type ConfirmConfig,
} from "./shared";


export function PickupsPanel({ initialCode }: { initialCode: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [result, setResult] = useState<PickupLookupResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmConfig | null>(null);
  const { toast, show } = useToast();

  async function lookup(raw: string): Promise<void> {
    const normalized = normalizePickupCode(raw);
    if (!isValidPickupCode(normalized)) {
      setResult(null);
      setMessage(PICKUP_CODE_FORMAT_MESSAGE);
      return;
    }
    setSearching(true);
    setMessage(null);
    router.replace(`/admin${buildQuery({ tab: "pickups", code: normalized })}`, { scroll: false });
    const res = await adminGet(
      `/api/v1/admin/pickups?code=${encodeURIComponent(normalized)}`,
      adminPickupLookupResponseSchema
    );
    setSearching(false);
    if (res.ok) setResult(res.data);
    else {
      setResult(null);
      setMessage(firstFieldError(res));
    }
  }

  useEffect(() => {
    if (initialCode.length > 0) void lookup(initialCode);
    // run once for deep-links
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function confirmPickup(): Promise<void> {
    if (result === null || confirming) return;
    setConfirming(true);
    const res = await adminPost(
      "/api/v1/admin/pickup-confirmations",
      { pickupCode: result.participation.pickupCode },
      adminPickupLookupResponseSchema
    );
    setConfirming(false);
    if (res.ok) {
      setResult(res.data);
      show("success", "تم تأكيد الاستلام");
    } else {
      show("error", res.error);
    }
  }

  function askCancel(): void {
    if (result === null) return;
    const { id, neighborName } = result.participation;
    setConfirm({
      title: "إلغاء المشاركة",
      description: `سيتم حذف مشاركة «${neighborName}» وإعادة وحداتها للجمعية. لا يمكن التراجع.`,
      confirmLabel: "إلغاء المشاركة",
      danger: true,
      onConfirm: async () => {
        const res = await adminDelete(`/api/v1/admin/participations/${id}`);
        if (!res.ok) return res.error;
        setResult(null);
        setMessage("أُلغيت المشاركة وأُعيدت وحداتها للجمعية");
        show("success", "أُلغيت المشاركة");
        return null;
      },
    });
  }

  return (
    <section aria-labelledby="pickups-heading" className="space-y-4">
      <h2 id="pickups-heading" className="font-display text-lg font-bold text-ink">
        البحث بكود الاستلام
      </h2>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void lookup(code);
        }}
      >
        <div className="w-full max-w-xs">
          <Field id="pickup-code" label="كود الاستلام">
            <input
              id="pickup-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="JW-XXXXXXXX"
              maxLength={16}
              autoComplete="off"
              dir="ltr"
              className={`${inputClass} font-mono uppercase tabular-nums`}
            />
          </Field>
        </div>
        <PrimaryButton type="submit" pending={searching}>
          <Search className="h-4 w-4" aria-hidden="true" />
          بحث
        </PrimaryButton>
      </form>

      {message !== null && (
        <p className="text-sm text-ink-muted" role="status">
          {message}
        </p>
      )}

      {result !== null && (
        <article className="space-y-4 rounded-2xl border border-border bg-surface p-5" aria-label="نتيجة البحث">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-2xl font-semibold tabular-nums text-ink" dir="ltr">
              {result.participation.pickupCode}
            </p>
            {result.participation.isPickedUp ? (
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                تم الاستلام
                {result.participation.pickedUpAt !== null && (
                  <span className="ms-1 text-xs tabular-nums text-ink-muted">
                    {formatDate(result.participation.pickedUpAt)}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-sm font-semibold text-gold">بانتظار الاستلام</span>
            )}
          </div>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-ink-muted">الجار</dt>
              <dd className="font-semibold text-ink">{result.participation.neighborName}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">الهاتف</dt>
              <dd className="tabular-nums text-ink" dir="ltr">
                {result.participation.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">الكمية</dt>
              <dd className="tabular-nums text-ink">{result.participation.units} وحدة</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">الجمعية</dt>
              <dd className="flex flex-wrap items-center gap-2 text-ink">
                {result.pool.title}
                <PoolStatusBadge status={result.pool.status} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">الموقع</dt>
              <dd className="text-ink">
                {result.pool.city} · {result.pool.neighborhood}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">نقطة الاستلام</dt>
              <dd className="text-ink">{result.pool.pickupPoint}</dd>
            </div>
          </dl>
          {!result.participation.isPickedUp && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <PrimaryButton pending={confirming} onClick={() => void confirmPickup()}>
                <TicketCheck className="h-4 w-4" aria-hidden="true" />
                تأكيد الاستلام
              </PrimaryButton>
              <GhostButton danger onClick={askCancel}>
                إلغاء المشاركة
              </GhostButton>
            </div>
          )}
        </article>
      )}

      {confirm !== null && <ConfirmDialog config={confirm} onClose={() => setConfirm(null)} />}
      <ToastView toast={toast} />
    </section>
  );
}
