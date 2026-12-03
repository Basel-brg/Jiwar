"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, PackagePlus, Pencil, PowerOff, Power, RefreshCw } from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import { CATEGORY_LABELS, serviceResponseSchema, servicesResponseSchema, type ServiceView } from "../schemas";
import { apiRequest, errorMessage } from "./api";
import { ServiceForm } from "./ServiceForm";
import { ToastView, useToast } from "./Toast";

type Load = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; services: ServiceView[] };

export function ServicesTab() {
  const [state, setState] = useState<Load>({ kind: "loading" });
  const [editing, setEditing] = useState<ServiceView | "new" | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const { toast, show } = useToast();

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      const res = await apiRequest("/api/supplier/services", servicesResponseSchema);
      setState({ kind: "ready", services: res.services });
    } catch (e) {
      setState({ kind: "error", message: errorMessage(e) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(s: ServiceView) {
    if (togglingId !== null) return;
    setTogglingId(s.id);
    try {
      const res = await apiRequest(`/api/supplier/services/${s.id}`, serviceResponseSchema, {
        method: "PATCH",
        body: { isActive: !s.isActive },
      });
      setState((cur) =>
        cur.kind === "ready" ? { kind: "ready", services: cur.services.map((x) => (x.id === s.id ? res.service : x)) } : cur
      );
      show("success", res.service.isActive ? "تم تفعيل العرض" : "تم إيقاف العرض");
    } catch (e) {
      show("error", errorMessage(e));
    } finally {
      setTogglingId(null);
    }
  }

  function saved(s: ServiceView, created: boolean) {
    setState((cur) => {
      if (cur.kind !== "ready") return cur;
      return {
        kind: "ready",
        services: created ? [s, ...cur.services] : cur.services.map((x) => (x.id === s.id ? s : x)),
      };
    });
    setEditing(null);
    show("success", created ? "تمت إضافة العرض" : "تم حفظ التعديلات");
  }

  return (
    <section aria-labelledby="services-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="services-heading" className="text-xl font-bold text-ink">عروض الجملة</h2>
        {editing === null && (
          <button type="button" onClick={() => setEditing("new")} className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover">
            <PackagePlus className="size-4" aria-hidden="true" />
            إضافة عرض
          </button>
        )}
      </div>

      {editing !== null && (
        <ServiceForm
          key={editing === "new" ? "new" : editing.id}
          service={editing === "new" ? null : editing}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      )}

      {state.kind === "loading" && (
        <div className="space-y-3" aria-busy="true" aria-label="جارٍ تحميل العروض">
          {[0, 1].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface-subtle" />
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

      {state.kind === "ready" && state.services.length === 0 && editing === null && (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="font-semibold text-ink">لا توجد عروض بعد</p>
          <p className="mt-1 text-sm text-ink-muted">أضف أول عرض جملة ليتمكن الجيران من فتح جمعيات عليه.</p>
        </div>
      )}

      {state.kind === "ready" && state.services.length > 0 && (
        <ul className="space-y-3">
          {state.services.map((s) => (
            <li key={s.id} className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-ink">{s.title}</h3>
                    <span className="rounded-full border border-gold/50 bg-gold-soft px-2.5 py-0.5 text-xs font-semibold text-ink">{CATEGORY_LABELS[s.category]}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.isActive ? "bg-surface-subtle text-success" : "bg-surface-subtle text-ink-muted"}`}>
                      {s.isActive ? "فعّال" : "متوقف"}
                    </span>
                  </div>
                  <p className="text-sm text-ink-muted">
                    <span className="tabular-nums">{formatUsdFromCents(s.basePriceCents)}</span> / {s.unitLabel} · حتى{" "}
                    <span className="tabular-nums">{s.maxUnits}</span> وحدة
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setEditing(s)} disabled={togglingId === s.id} className="pressable inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle">
                    <Pencil className="size-4" aria-hidden="true" />
                    تعديل
                  </button>
                  <button type="button" onClick={() => void toggle(s)} disabled={togglingId !== null} className="pressable inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle disabled:opacity-60">
                    {togglingId === s.id ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : s.isActive ? <PowerOff className="size-4" aria-hidden="true" /> : <Power className="size-4" aria-hidden="true" />}
                    {s.isActive ? "إيقاف" : "تفعيل"}
                  </button>
                </div>
              </div>
              <ol className="mt-3 flex flex-wrap gap-2" aria-label="شرائح الخصم">
                {s.tiers.map((t) => (
                  <li key={t.id} className="rounded-lg border border-accent/50 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-ink">
                    من <span className="tabular-nums">{t.minUnits}</span> وحدة: <span className="tabular-nums">{formatUsdFromCents(t.priceCents)}</span>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}
      <ToastView toast={toast} />
    </section>
  );
}
