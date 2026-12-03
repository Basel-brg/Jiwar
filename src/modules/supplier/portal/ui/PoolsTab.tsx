"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { CheckCircle2, ChevronDown, Loader2, MapPin, RefreshCw, ScanLine, Truck, PackageCheck } from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import {
  POOL_STATUS_LABELS,
  participantsResponseSchema,
  pickupConfirmSchema,
  pickupResponseSchema,
  poolsResponseSchema,
  type ParticipantView,
  type PoolView,
} from "../schemas";
import { apiRequest, errorMessage, formatDate } from "./api";
import { ToastView, useToast } from "./Toast";

type Load = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; pools: PoolView[] };
type PartsState = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; items: ParticipantView[] };

const statusResponseSchema = z.object({ id: z.string(), status: z.enum(["OPEN", "LOCKED", "SHIPPING", "DELIVERED"]) });

export function PoolsTab() {
  const [state, setState] = useState<Load>({ kind: "loading" });
  const [parts, setParts] = useState<Record<string, PartsState>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [advanceFor, setAdvanceFor] = useState<{ poolId: string; toStatus: "SHIPPING" | "DELIVERED" } | null>(null);
  const [note, setNote] = useState("");
  const [advancing, setAdvancing] = useState(false);
  const [rowPending, setRowPending] = useState<string | null>(null);
  const { toast, show } = useToast();

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      const res = await apiRequest("/api/supplier/pools", poolsResponseSchema);
      setState({ kind: "ready", pools: res.pools });
    } catch (e) {
      setState({ kind: "error", message: errorMessage(e) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const loadParts = useCallback(async (poolId: string) => {
    setParts((p) => ({ ...p, [poolId]: { kind: "loading" } }));
    try {
      const res = await apiRequest(`/api/supplier/pools/${poolId}/participants`, participantsResponseSchema);
      setParts((p) => ({ ...p, [poolId]: { kind: "ready", items: res.participants } }));
    } catch (e) {
      setParts((p) => ({ ...p, [poolId]: { kind: "error", message: errorMessage(e) } }));
    }
  }, []);

  function toggleExpand(poolId: string) {
    if (expanded === poolId) {
      setExpanded(null);
      return;
    }
    setExpanded(poolId);
    if (parts[poolId] === undefined) void loadParts(poolId);
  }

  function markPickedLocal(poolId: string, participationId: string, picked: boolean, at: string | null) {
    setParts((p) => {
      const cur = p[poolId];
      if (cur === undefined || cur.kind !== "ready") return p;
      return {
        ...p,
        [poolId]: {
          kind: "ready",
          items: cur.items.map((x) => (x.id === participationId ? { ...x, isPickedUp: picked, pickedUpAt: at } : x)),
        },
      };
    });
    setState((s) =>
      s.kind === "ready"
        ? {
            kind: "ready",
            pools: s.pools.map((pl) =>
              pl.id === poolId ? { ...pl, pickedUpCount: Math.max(0, pl.pickedUpCount + (picked ? 1 : -1)) } : pl
            ),
          }
        : s
    );
  }

  async function confirmRow(poolId: string, item: ParticipantView) {
    if (rowPending !== null || item.isPickedUp) return;
    setRowPending(item.id);
    markPickedLocal(poolId, item.id, true, new Date().toISOString()); // optimistic
    try {
      await apiRequest("/api/supplier/pickups/confirm", pickupResponseSchema, {
        method: "POST",
        body: { pickupCode: item.pickupCode },
      });
      show("success", `تم تأكيد استلام ${item.neighborName}`);
    } catch (e) {
      markPickedLocal(poolId, item.id, false, null); // rollback
      show("error", errorMessage(e));
    } finally {
      setRowPending(null);
    }
  }

  async function submitCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (confirming) return;
    const check = pickupConfirmSchema.safeParse({ pickupCode: code });
    if (!check.success) {
      setCodeError(check.error.issues[0]?.message ?? "كود غير صالح");
      return;
    }
    setCodeError(null);
    setConfirming(true);
    try {
      const res = await apiRequest("/api/supplier/pickups/confirm", pickupResponseSchema, {
        method: "POST",
        body: check.data,
      });
      markPickedLocal(res.participation.poolId, res.participation.id, true, res.participation.pickedUpAt);
      show("success", `تم تأكيد استلام ${res.participation.neighborName} (${res.participation.units} وحدة)`);
      setCode("");
    } catch (err) {
      setCodeError(errorMessage(err));
    } finally {
      setConfirming(false);
    }
  }

  async function advance() {
    if (advanceFor === null || advancing) return;
    setAdvancing(true);
    try {
      const trimmed = note.trim();
      const res = await apiRequest(`/api/supplier/pools/${advanceFor.poolId}/status`, statusResponseSchema, {
        method: "PATCH",
        body: trimmed.length > 0 ? { toStatus: advanceFor.toStatus, note: trimmed } : { toStatus: advanceFor.toStatus },
      });
      setState((s) =>
        s.kind === "ready"
          ? { kind: "ready", pools: s.pools.map((p) => (p.id === res.id ? { ...p, status: res.status } : p)) }
          : s
      );
      show("success", `تم تحديث الحالة إلى: ${POOL_STATUS_LABELS[res.status]}`);
      setAdvanceFor(null);
      setNote("");
    } catch (e) {
      show("error", errorMessage(e));
    } finally {
      setAdvancing(false);
    }
  }

  return (
    <section aria-labelledby="pools-heading" className="space-y-5">
      <h2 id="pools-heading" className="text-xl font-bold text-ink">جمعياتي</h2>

      <form onSubmit={submitCode} noValidate className="rounded-2xl border border-border bg-surface-subtle p-4 sm:p-5">
        <label htmlFor="pickup-code" className="mb-2 flex items-center gap-2 text-sm font-bold text-ink">
          <ScanLine className="size-4 text-brand" aria-hidden="true" />
          تأكيد استلام جار بالكود
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="pickup-code"
            dir="ltr"
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="JW-XXXX"
            disabled={confirming}
            aria-describedby={codeError !== null ? "pickup-code-error" : undefined}
            aria-invalid={codeError !== null}
            className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-start font-mono text-sm uppercase tabular-nums text-ink"
          />
          <button type="submit" disabled={confirming || code.trim().length === 0} className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:opacity-60">
            {confirming ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="size-4" aria-hidden="true" />}
            تأكيد الاستلام
          </button>
        </div>
        {codeError !== null && (
          <p id="pickup-code-error" role="alert" className="mt-2 text-sm font-medium text-danger">{codeError}</p>
        )}
      </form>

      {state.kind === "loading" && (
        <div className="space-y-3" aria-busy="true" aria-label="جارٍ تحميل الجمعيات">
          {[0, 1].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-surface-subtle" />
          ))}
        </div>
      )}

      {state.kind === "error" && (
        <div role="alert" className="rounded-2xl border border-border bg-surface p-6 text-center">
          <p className="mb-3 text-sm font-medium text-danger">{state.message}</p>
          <button type="button" onClick={() => void load()} className="pressable inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle">
            <RefreshCw className="size-4" aria-hidden="true" />
            إعادة المحاولة
          </button>
        </div>
      )}

      {state.kind === "ready" && state.pools.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="font-semibold text-ink">لا توجد جمعيات على عروضك حتى الآن</p>
          <p className="mt-1 text-sm text-ink-muted">ستظهر هنا فور أن يفتح الجيران جمعيات على خدماتك.</p>
        </div>
      )}

      {state.kind === "ready" && state.pools.length > 0 && (
        <ul className="space-y-4">
          {state.pools.map((pool) => {
            const next =
              pool.status === "LOCKED" ? ("SHIPPING" as const) : pool.status === "SHIPPING" ? ("DELIVERED" as const) : null;
            const isOpen = expanded === pool.id;
            const p = parts[pool.id];
            return (
              <li key={pool.id} className="rounded-2xl border border-border bg-surface">
                <div className="space-y-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-ink">{pool.title}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
                        <MapPin className="size-4 shrink-0" aria-hidden="true" />
                        {pool.city} · {pool.neighborhood}
                      </p>
                    </div>
                    <span className="rounded-full border border-gold/50 bg-gold-soft px-3 py-1 text-xs font-semibold text-ink">{POOL_STATUS_LABELS[pool.status]}</span>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-xs text-ink-muted">الحجز</dt>
                      <dd className="font-semibold tabular-nums text-ink">{pool.claimedUnits} / {pool.maxUnits} {pool.unitLabel}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">السعر الحالي</dt>
                      <dd className="font-semibold tabular-nums text-ink">
                        {formatUsdFromCents(pool.activePriceCents)}
                        {pool.discountPercent > 0 && <span className="ms-1 text-xs text-success">(-{pool.discountPercent}%)</span>}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">ينتهي في</dt>
                      <dd className="font-semibold tabular-nums text-ink">{formatDate(pool.expiresAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">الاستلام</dt>
                      <dd className="font-semibold tabular-nums text-ink">{pool.pickedUpCount} / {pool.participantsCount}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-2">
                    {next !== null && advanceFor?.poolId !== pool.id && (
                      <button type="button" onClick={() => { setAdvanceFor({ poolId: pool.id, toStatus: next }); setNote(""); }} className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-surface hover:bg-brand-hover">
                        {next === "SHIPPING" ? <Truck className="size-4" aria-hidden="true" /> : <PackageCheck className="size-4" aria-hidden="true" />}
                        {next === "SHIPPING" ? "بدء الشحن" : "تأكيد التسليم"}
                      </button>
                    )}
                    <button type="button" onClick={() => toggleExpand(pool.id)} aria-expanded={isOpen} className="pressable inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle">
                      المشاركون ({pool.participantsCount})
                      <ChevronDown className={`size-4 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                    </button>
                  </div>

                  {advanceFor?.poolId === pool.id && (
                    <div className="space-y-3 rounded-xl bg-accent-soft p-4" role="group" aria-label="تأكيد تغيير الحالة">
                      <p className="text-sm font-semibold text-ink">
                        سيتم نقل الجمعية إلى «{POOL_STATUS_LABELS[advanceFor.toStatus]}» ولا يمكن التراجع. هل أنت متأكد؟
                      </p>
                      <div>
                        <label htmlFor={`note-${pool.id}`} className="mb-1 block text-xs font-medium text-ink-muted">ملاحظة للخط الزمني (اختياري)</label>
                        <input id={`note-${pool.id}`} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} disabled={advancing} className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink" />
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => void advance()} disabled={advancing} className="pressable inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-canvas disabled:opacity-60">
                          {advancing && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                          نعم، تأكيد
                        </button>
                        <button type="button" onClick={() => setAdvanceFor(null)} disabled={advancing} className="pressable rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink">
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {isOpen && (
                  <div className="border-t border-border p-4 sm:p-5">
                    {(p === undefined || p.kind === "loading") && <div className="h-16 animate-pulse rounded-xl bg-surface-subtle" aria-busy="true" />}
                    {p?.kind === "error" && (
                      <div role="alert" className="text-center">
                        <p className="mb-2 text-sm font-medium text-danger">{p.message}</p>
                        <button type="button" onClick={() => void loadParts(pool.id)} className="pressable inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm font-semibold text-ink">
                          <RefreshCw className="size-4" aria-hidden="true" />
                          إعادة المحاولة
                        </button>
                      </div>
                    )}
                    {p?.kind === "ready" && p.items.length === 0 && <p className="text-center text-sm text-ink-muted">لا يوجد مشاركون بعد.</p>}
                    {p?.kind === "ready" && p.items.length > 0 && (
                      <ul className="divide-y divide-border">
                        {p.items.map((item) => (
                          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="font-semibold text-ink">{item.neighborName}</p>
                              <p className="text-xs text-ink-muted">
                                <span dir="ltr" className="tabular-nums">{item.maskedPhone}</span> · <span className="tabular-nums">{item.units}</span> {pool.unitLabel}
                              </p>
                            </div>
                            <span dir="ltr" className="rounded-lg bg-surface-subtle px-3 py-1.5 font-mono text-sm font-semibold tabular-nums text-ink">{item.pickupCode}</span>
                            {item.isPickedUp ? (
                              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                                <CheckCircle2 className="size-4" aria-hidden="true" />
                                تم الاستلام
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void confirmRow(pool.id, item)}
                                disabled={rowPending !== null || (pool.status !== "SHIPPING" && pool.status !== "DELIVERED")}
                                title={pool.status === "SHIPPING" || pool.status === "DELIVERED" ? undefined : "متاح بعد بدء الشحن"}
                                className="pressable rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:opacity-50"
                              >
                                تأكيد الاستلام
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <ToastView toast={toast} />
    </section>
  );
}
