import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, MapPin, ShieldCheck, Users } from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/features/pools/schemas";
import type { PoolStatus, PoolSummaryCardContract } from "@/types/contracts";

interface PoolCardProps {
  pool: PoolSummaryCardContract;
}

const STATUS_BADGE_CLASSES: Readonly<Record<PoolStatus, string>> = {
  OPEN: "border-brand/25 bg-surface/95 text-brand",
  LOCKED: "border-gold/50 bg-gold-soft text-ink",
  SHIPPING: "border-accent/50 bg-accent-soft text-ink",
  DELIVERED: "bg-success text-surface",
  EXPIRED: "border-border bg-surface-subtle text-ink-muted",
};

const CTA_LABEL_BY_STATUS: Readonly<Record<PoolStatus, string>> = {
  OPEN: "انضم لحملة الحي",
  LOCKED: "تفاصيل الحملة المكتملة",
  SHIPPING: "متابعة توصيل الحملة",
  DELIVERED: "عرض سجل التسليم",
  EXPIRED: "انتهت المهلة دون اكتمال",
};

export function PoolCard({ pool }: PoolCardProps) {
  const fillPercent =
    pool.maxUnits > 0
      ? Math.min(100, Math.round((pool.claimedUnits / pool.maxUnits) * 100))
      : 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-brand/50">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
        <Image
          src={pool.imageUrl}
          alt={pool.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.02]"
        />

        <div className="absolute top-3 start-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold text-canvas backdrop-blur-sm">
            <MapPin className="h-3.5 w-3.5 text-accent" />
            {pool.city} · {pool.neighborhood}
          </span>
          <span className="rounded-full bg-surface/95 px-2.5 py-1 text-xs font-semibold text-ink">
            {CATEGORY_LABELS[pool.category]}
          </span>
        </div>

        <div className="absolute top-3 end-3">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold backdrop-blur-sm ${STATUS_BADGE_CLASSES[pool.status]}`}
          >
            {STATUS_LABELS[pool.status]}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink-muted">
            <span className="inline-flex items-center gap-1 font-semibold text-brand">
              <span>{pool.supplierName}</span>
            </span>
            {pool.supplierVerified && (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-gold-soft px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                <ShieldCheck className="h-3 w-3 shrink-0 text-gold" />
                <span>مورّد موثّق قانونياً</span>
              </span>
            )}
          </div>

          <h3 className="mt-2.5 text-lg font-bold leading-snug text-ink sm:text-xl">
            {pool.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted line-clamp-1">
            {pool.description}
          </p>
        </div>

        <div className="mt-5 space-y-4 border-t border-border pt-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <span className="block text-xs font-medium text-ink-muted">
                السعر الحالي
              </span>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="tabular-nums text-2xl font-bold text-ink">
                  {formatUsdFromCents(pool.pricing.activePriceCents)}
                </span>
                {pool.basePriceCents > pool.pricing.activePriceCents && (
                  <span className="tabular-nums text-sm text-ink-muted line-through">
                    {formatUsdFromCents(pool.basePriceCents)}
                  </span>
                )}
              </div>
            </div>

            <div className="text-end">
              <span className="block text-xs font-medium text-ink-muted">
                سعر الجملة المستهدف
              </span>
              <span className="tabular-nums text-lg font-bold text-brand">
                {formatUsdFromCents(pool.pricing.lowestTierPriceCents)}
              </span>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="tabular-nums inline-flex items-center gap-1 text-ink">
                <Users className="h-3.5 w-3.5 text-brand" />
                انضم {pool.claimedUnits} / {pool.maxUnits} جار
              </span>
              <span className="tabular-nums text-accent">
                {pool.pricing.nextTier !== null
                  ? `باقي ${pool.pricing.nextTier.unitsRemaining} لهبوط السعر`
                  : "أقل سعر جملة مفعّل!"}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={pool.claimedUnits}
              aria-valuemin={0}
              aria-valuemax={pool.maxUnits}
              aria-label={`اكتمال الجمعية ${fillPercent}%`}
              className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  pool.status === "DELIVERED" ? "bg-success" : "bg-brand"
                }`}
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="tabular-nums text-xs font-semibold text-ink-muted">
              وفّر الحي:{" "}
              <strong className="text-brand">
                {formatUsdFromCents(pool.pricing.totalNeighborhoodSavedCents)}
              </strong>
            </span>

            <Link
              href={`/pools/${pool.slug}`}
              className="pressable inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-surface hover:bg-brand-hover active:scale-[0.97] sm:text-sm"
            >
              <span>{CTA_LABEL_BY_STATUS[pool.status]}</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function PoolCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-border bg-surface"
    >
      <div className="aspect-[16/9] w-full bg-surface-subtle" />
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="h-4 w-32 rounded-full bg-surface-subtle" />
            <div className="h-4 w-20 rounded-full bg-surface-subtle" />
          </div>
          <div className="h-6 w-4/5 rounded-lg bg-surface-subtle" />
          <div className="h-4 w-full rounded-lg bg-surface-subtle" />
        </div>

        <div className="mt-5 space-y-4 border-t border-border pt-4">
          <div className="flex items-baseline justify-between gap-4">
            <div className="space-y-1.5">
              <div className="h-3 w-20 rounded bg-surface-subtle" />
              <div className="h-7 w-24 rounded-lg bg-surface-subtle" />
            </div>
            <div className="space-y-1.5 text-end">
              <div className="h-3 w-20 rounded bg-surface-subtle" />
              <div className="h-6 w-20 rounded-lg bg-surface-subtle" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <div className="h-3 w-24 rounded bg-surface-subtle" />
              <div className="h-3 w-20 rounded bg-surface-subtle" />
            </div>
            <div className="h-2.5 w-full rounded-full bg-surface-subtle" />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="h-4 w-28 rounded bg-surface-subtle" />
            <div className="h-10 w-32 rounded-xl bg-surface-subtle" />
          </div>
        </div>
      </div>
    </div>
  );
}
