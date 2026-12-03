"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  GitMerge,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import { CATEGORY_LABELS } from "@/modules/pools/ui/public-api";
import type { PoolSummaryCardContract } from "@/types/contracts";

export interface SameNeighborhoodAlertCardProps {
  existingPool: PoolSummaryCardContract;
  matchKind: "EXACT_SERVICE" | "SAME_CATEGORY";
  confirmDistinctService?: boolean;
  onConfirmDistinctChange?: (confirmed: boolean) => void;
}

export function SameNeighborhoodAlertCard({
  existingPool,
  matchKind,
  confirmDistinctService = false,
  onConfirmDistinctChange,
}: SameNeighborhoodAlertCardProps) {
  const remainingUnits = Math.max(
    0,
    existingPool.maxUnits - existingPool.claimedUnits
  );
  const fillPercent = Math.min(
    100,
    Math.round((existingPool.claimedUnits / existingPool.maxUnits) * 100)
  );

  return (
    <aside
      role="alert"
      aria-live="polite"
      className="rounded-2xl border-2 border-accent/40 bg-accent-soft p-5 sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-canvas">
          <GitMerge className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-accent">
              {matchKind === "EXACT_SERVICE"
                ? "تطابق تام في نفس الحي"
                : "جمعية نشطة من نفس الفئة في حيك"}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted">
              <MapPin className="h-3.5 w-3.5 text-accent" />
              {existingPool.city} · {existingPool.neighborhood}
            </span>
          </div>

          <p className="text-base font-bold leading-relaxed text-ink">
            يوجد جمعية مفتوحة حالياً في حيك ولا يزال متاحاً الانضمام إليها!
            انضم لجيرانك لتخفيض السعر أسرع بدلاً من فتح جمعية جديدة
          </p>
        </div>
      </div>

      {/* Existing Active Pool Summary Card */}
      <div className="mt-4 rounded-xl border border-accent/25 bg-surface p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-muted">
              <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-semibold text-ink">
                {CATEGORY_LABELS[existingPool.category]}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-brand">
                <ShieldCheck className="h-3.5 w-3.5" />
                {existingPool.supplierName}
              </span>
            </div>

            <h3 className="text-base font-bold leading-snug text-ink sm:text-lg">
              {existingPool.title}
            </h3>

            <p className="text-xs text-ink-muted">
              نقطة التسليم بالحي:{" "}
              <strong className="font-semibold text-ink">
                {existingPool.pickupPoint}
              </strong>
            </p>
          </div>

          {/* Pricing Comparison */}
          <div className="flex shrink-0 items-center gap-5 rounded-xl bg-canvas px-4 py-3 sm:text-end">
            <div>
              <span className="block text-[11px] font-medium text-ink-muted">
                السعر الحالي
              </span>
              <span className="tabular-nums text-xl font-bold text-ink">
                {formatUsdFromCents(existingPool.pricing.activePriceCents)}
              </span>
            </div>
            <div className="h-8 w-px bg-border" aria-hidden="true" />
            <div>
              <span className="block text-[11px] font-medium text-ink-muted">
                هدف الجملة
              </span>
              <span className="tabular-nums text-xl font-bold text-brand">
                {formatUsdFromCents(existingPool.pricing.lowestTierPriceCents)}
              </span>
            </div>
          </div>
        </div>

        {/* Capacity Progress */}
        <div className="mt-4 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span className="tabular-nums inline-flex items-center gap-1.5 text-ink">
              <Users className="h-3.5 w-3.5 text-brand" />
              عدد المنضمين: {existingPool.claimedUnits} /{" "}
              {existingPool.maxUnits} حصة
            </span>
            <span className="tabular-nums text-accent">
              متاح {remainingUnits} حصص للانضمام الفوري
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-brand transition-all duration-300"
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        {/* Direct CTA to Existing Pool */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={`/pools/${existingPool.slug}`}
            className="pressable inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-surface hover:bg-brand-hover"
          >
            انضم إلى جمعية حيك الآن
            <ArrowLeft className="h-4 w-4" />
          </Link>

          {matchKind === "EXACT_SERVICE" && (
            <span className="text-xs font-medium text-ink-muted">
              لا يمكن تكرار نفس العرض في ذات الحي أثناء توفر مقاعد شاغرة.
            </span>
          )}
        </div>
      </div>

      {/* Optional Override ONLY for SAME_CATEGORY (distinct supplier/offering) */}
      {matchKind === "SAME_CATEGORY" &&
        onConfirmDistinctChange !== undefined && (
          <div className="mt-4 rounded-xl border border-border bg-surface/90 p-3.5">
            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-ink sm:text-sm">
              <input
                type="checkbox"
                checked={confirmDistinctService}
                onChange={(e) => onConfirmDistinctChange(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-brand"
              />
              <span>
                أدرك وجود جمعية مفتوحة في الحي ضمن نفس الفئة، وأؤكد رغبتي في
                فتح جمعية مستقلة لأن العرض المختار مختلف بمواصفاته أو مورّده.
              </span>
              {confirmDistinctService && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              )}
            </label>
          </div>
        )}
    </aside>
  );
}
