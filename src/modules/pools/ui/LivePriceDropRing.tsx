"use client";

import { useState } from "react";
import { Users, Sparkles, RotateCcw, CheckCircle2, ShieldCheck } from "lucide-react";
import { calculatePoolPricing, formatUsdFromCents } from "@/lib/pricing";
import type { PriceTierContract } from "@/types/contracts";

interface LivePriceDropRingProps {
  title: string;
  neighborhoodLabel: string;
  supplierName: string;
  unitLabel: string;
  basePriceCents: number;
  maxUnits: number;
  initialClaimedUnits: number;
  tiers: readonly PriceTierContract[];
  interactiveDemo?: boolean;
  claimedUnitsOverride?: number;
  previewAdditionalUnits?: number;
}

export function LivePriceDropRing({
  title,
  neighborhoodLabel,
  supplierName,
  unitLabel,
  basePriceCents,
  maxUnits,
  initialClaimedUnits,
  tiers,
  interactiveDemo = false,
  claimedUnitsOverride,
  previewAdditionalUnits = 0,
}: LivePriceDropRingProps) {
  const [demoClaimedUnits, setDemoClaimedUnits] =
    useState<number>(initialClaimedUnits);

  const safeMaxUnits = Math.max(1, maxUnits);
  const rawBaseUnits =
    !interactiveDemo && claimedUnitsOverride !== undefined
      ? claimedUnitsOverride
      : demoClaimedUnits;
  const baseUnits = Math.max(0, Math.min(safeMaxUnits, rawBaseUnits));
  const previewUnits =
    !interactiveDemo && previewAdditionalUnits > 0
      ? Math.max(0, Math.min(safeMaxUnits - baseUnits, previewAdditionalUnits))
      : 0;

  const effectiveUnits = baseUnits + previewUnits;
  const isPreviewActive = previewUnits > 0;

  const sortedTiers = [...tiers].sort((a, b) => a.minUnits - b.minUnits);
  const basePricing = calculatePoolPricing(basePriceCents, sortedTiers, baseUnits);
  const pricing = calculatePoolPricing(basePriceCents, sortedTiers, effectiveUnits);
  const tierImprovedByPreview =
    isPreviewActive && pricing.activePriceCents < basePricing.activePriceCents;

  const baseRatio = Math.min(1, Math.max(0, baseUnits / safeMaxUnits));
  const totalRatio = Math.min(1, Math.max(0, effectiveUnits / safeMaxUnits));

  const size = 236;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const baseDashoffset = circumference * (1 - baseRatio);
  const totalDashoffset = circumference * (1 - totalRatio);

  const isFull = effectiveUnits >= safeMaxUnits;

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <p className="text-base font-bold text-ink">{title}</p>
          <p className="mt-0.5 text-xs font-medium text-ink-muted">
            {neighborhoodLabel} · {unitLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isPreviewActive && (
            <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-accent/50 bg-accent-soft px-2.5 py-1 text-xs font-semibold text-ink">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              معاينة (+{previewUnits})
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold-soft px-3 py-1 text-xs font-semibold text-ink">
            <ShieldCheck className="h-3.5 w-3.5 text-gold" />
            {supplierName}
          </span>
        </div>
      </div>

      <div className="mt-6 grid items-center gap-6 sm:grid-cols-[236px_1fr]">
        {/* Architectural Radial Wholesale Gauge */}
        <div className="relative mx-auto flex h-[236px] w-[236px] items-center justify-center">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            aria-label={`اكتمل ${effectiveUnits} من أصل ${safeMaxUnits}`}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#F2ECE1"
              strokeWidth={strokeWidth}
            />
            {/* Live Preview Arc Segment */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#C85A28"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={totalDashoffset}
              opacity={isPreviewActive ? 1 : 0}
              className="ring-arc-transition transition-[stroke-dashoffset,opacity] duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
            />
            {/* Committed Neighbors Arc */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={baseUnits >= safeMaxUnits ? "#166534" : "#1B4D3E"}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={baseDashoffset}
              opacity={baseUnits > 0 ? 1 : 0}
              className="ring-arc-transition transition-[stroke-dashoffset,stroke,opacity] duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
            <span className="text-xs font-medium text-ink-muted">
              {isPreviewActive ? "السعر المتوقع للفرد" : "السعر الحالي للفرد"}
            </span>
            <span
              className={`tabular-nums mt-1 text-4xl font-extrabold tracking-tight transition-colors duration-200 ${
                tierImprovedByPreview ? "text-accent" : "text-brand"
              }`}
            >
              {formatUsdFromCents(pricing.activePriceCents)}
            </span>
            {pricing.discountPercent > 0 ? (
              <span className="tabular-nums mt-1.5 inline-flex items-center gap-1 rounded-full border border-accent/50 bg-accent-soft px-2.5 py-0.5 text-xs font-bold text-ink">
                وفّر {pricing.discountPercent}% (
                <span className="line-through opacity-75">
                  {formatUsdFromCents(basePriceCents)}
                </span>
                )
              </span>
            ) : (
              <span className="mt-1.5 text-xs font-medium text-ink-muted">
                سعر المفرّق المبدئي
              </span>
            )}
            <span className="tabular-nums mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand">
              <Users className="h-3.5 w-3.5" />
              <span>
                {effectiveUnits} / {safeMaxUnits} حصص محجوزة
              </span>
            </span>
            {isPreviewActive && (
              <span className="tabular-nums mt-0.5 text-[11px] font-semibold text-accent">
                الحالي {baseUnits} + معاينتك {previewUnits}
              </span>
            )}
          </div>
        </div>

        {/* Tier Ladder + Neighborhood Savings */}
        <div className="space-y-3">
          <div className="space-y-2">
            {sortedTiers.map((tier, idx) => {
              const nextTierMin = sortedTiers[idx + 1]?.minUnits;
              const rangeLabel =
                nextTierMin !== undefined
                  ? `${tier.minUnits} – ${nextTierMin - 1} حصص`
                  : `${tier.minUnits} – ${safeMaxUnits} حصص (سعر الجملة الكامل)`;
              const isUnlocked = effectiveUnits >= tier.minUnits;
              const isCurrent = pricing.activeTierIndex === idx;
              const unlockedByPreview =
                isPreviewActive &&
                tier.minUnits > baseUnits &&
                effectiveUnits >= tier.minUnits;

              return (
                <div
                  key={tier.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition-colors duration-200 ${
                    isCurrent
                      ? tierImprovedByPreview
                        ? "border-accent bg-accent text-surface"
                        : "border-brand bg-brand text-canvas"
                      : isUnlocked
                        ? "border-brand/30 bg-surface-subtle text-ink"
                        : "border-border bg-canvas/60 text-ink-muted"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        isCurrent
                          ? "text-canvas"
                          : isUnlocked
                            ? "text-brand"
                            : "text-border"
                      }`}
                    />
                    <span className="tabular-nums text-xs font-semibold sm:text-sm">
                      {rangeLabel}
                    </span>
                    {unlockedByPreview && (
                      <span className="rounded-full bg-surface/20 px-2 py-0.5 text-[11px] font-semibold">
                        تُفتح بانضمامك
                      </span>
                    )}
                  </div>
                  <span className="tabular-nums text-sm font-bold">
                    {formatUsdFromCents(tier.priceCents)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-surface-subtle px-4 py-3">
            <span className="text-xs font-medium text-ink-muted">
              {isPreviewActive
                ? "إجمالي توفير الحي بعد انضمامك"
                : "إجمالي ما وفّره الحي حتى اللحظة"}
            </span>
            <span className="tabular-nums text-lg font-bold text-brand">
              {formatUsdFromCents(pricing.totalNeighborhoodSavedCents)}
            </span>
          </div>

          {pricing.nextTier !== null ? (
            <p className="tabular-nums text-xs font-medium text-accent">
              ينقص {pricing.nextTier.unitsRemaining} حصص فقط لينخفض السعر على
              الجميع إلى {formatUsdFromCents(pricing.nextTier.priceCents)}!
            </p>
          ) : (
            <p className="text-xs font-semibold text-success">
              تم فتح شريحة الجملة القصوى بالكامل لكل جيران الحي!
            </p>
          )}
        </div>
      </div>

      {interactiveDemo && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            معاينة حية: جرّب ضغط الزر لمشاهدة هبوط السعر اللحظي
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoClaimedUnits(initialClaimedUnits)}
              disabled={demoClaimedUnits === initialClaimedUnits}
              className="pressable inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:border-brand/40 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              إعادة
            </button>
            <button
              type="button"
              onClick={() =>
                setDemoClaimedUnits((prev) => Math.min(safeMaxUnits, prev + 1))
              }
              disabled={isFull}
              className="pressable inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-surface hover:bg-brand-hover disabled:opacity-50"
            >
              {isFull
                ? `اكتملت الحملة (${effectiveUnits}/${safeMaxUnits})`
                : "+ انضم كجار جديد لحملة الحي"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
