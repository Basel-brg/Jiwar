import { formatUsdFromCents } from "@/lib/pricing";
import type { OverviewData, PoolStatusValue } from "@/features/admin/types";

const STATUS_ORDER: readonly PoolStatusValue[] = ["OPEN", "LOCKED", "SHIPPING", "DELIVERED", "EXPIRED"];
const STATUS_LABEL: Record<PoolStatusValue, string> = {
  OPEN: "مفتوحة",
  LOCKED: "مقفلة",
  SHIPPING: "قيد الشحن",
  DELIVERED: "مُسلَّمة",
  EXPIRED: "منتهية",
};
const STATUS_BAR: Record<PoolStatusValue, string> = {
  OPEN: "bg-accent",
  LOCKED: "bg-gold",
  SHIPPING: "bg-brand-hover",
  DELIVERED: "bg-brand",
  EXPIRED: "bg-ink-muted",
};

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="text-end">
        <span className="font-display text-lg font-bold tabular-nums text-ink">{value}</span>
        {note !== undefined && <span className="ms-2 text-xs tabular-nums text-ink-muted">{note}</span>}
      </dd>
    </div>
  );
}

export function OverviewPanel({ data }: { data: OverviewData }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <section
        aria-labelledby="saved-heading"
        className="flex flex-col justify-between rounded-2xl bg-brand p-6 text-canvas"
      >
        <h2 id="saved-heading" className="text-sm font-semibold text-canvas/80">
          إجمالي ما وفّره الجيران حتى الآن
        </h2>
        <p className="mt-6 font-display text-5xl font-bold tabular-nums sm:text-6xl">
          {formatUsdFromCents(data.totalSavedCents)}
        </p>
        <p className="mt-4 text-sm tabular-nums text-canvas/80">
          عبر {data.totalPools} جمعية و{data.totalParticipants} مشاركة ({data.totalUnits} وحدة)
        </p>
      </section>

      <div className="space-y-6">
        <section aria-labelledby="ledger-heading" className="rounded-2xl border border-border bg-surface px-5">
          <h2 id="ledger-heading" className="sr-only">
            مؤشرات المنصة
          </h2>
          <dl className="divide-y divide-border">
            <Row label="مورّدون موثّقون" value={String(data.approvedSuppliers)} />
            <Row
              label="طلبات توثيق معلّقة"
              value={String(data.pendingSuppliers)}
              note={data.pendingSuppliers > 0 ? "تحتاج مراجعة" : undefined}
            />
            <Row
              label="نسبة استلام الحصص"
              value={data.pickupRatePercent === null ? "—" : `${data.pickupRatePercent}%`}
              note={`${data.pickedUpCount} من ${data.eligibleParticipations}`}
            />
          </dl>
        </section>

        <section aria-labelledby="status-heading" className="rounded-2xl border border-border bg-surface p-5">
          <h2 id="status-heading" className="text-sm font-semibold text-ink">
            الجمعيات حسب الحالة
          </h2>
          <div
            className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-surface-subtle"
            role="img"
            aria-label="توزيع الجمعيات حسب الحالة"
          >
            {STATUS_ORDER.map((s) =>
              data.poolsByStatus[s] > 0 ? (
                <span
                  key={s}
                  className={STATUS_BAR[s]}
                  style={{ width: `${(data.poolsByStatus[s] / Math.max(1, data.totalPools)) * 100}%` }}
                />
              ) : null
            )}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2">
            {STATUS_ORDER.map((s) => (
              <li key={s} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-ink-muted">
                  <span className={`h-2 w-2 rounded-full ${STATUS_BAR[s]}`} aria-hidden="true" />
                  {STATUS_LABEL[s]}
                </span>
                <span className="font-semibold tabular-nums text-ink">{data.poolsByStatus[s]}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
