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
}: LivePriceDropRingProps) {
  const [claimedUnits, setClaimedUnits] = useState<number>(initialClaimedUnits);

  const pricing = calculatePoolPricing(basePriceCents, tiers, claimedUnits);
  const progressRatio = Math.min(1, Math.max(0, claimedUnits / maxUnits));

  const size = 236;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const isFull = claimedUnits >= maxUnits;

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <p className="text-base font-bold text-ink">{title}</p>
          <p className="mt-0.5 text-xs font-medium text-ink-muted">
            {neighborhoodLabel} · {unitLabel}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-xs font-semibold text-gold">
          <ShieldCheck className="h-3.5 w-3.5" />
          {supplierName}
        </span>
      </div>

      <div className="mt-6 grid items-center gap-6 sm:grid-cols-[236px_1fr]">
        {/* Architectural Radial Wholesale Gauge */}
        <div className="relative mx-auto flex h-[236px] w-[236px] items-center justify-center">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            aria-label={`اكتمل ${claimedUnits} من أصل ${maxUnits}`}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#F2ECE1"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={isFull ? "#166534" : "#1B4D3E"}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="ring-arc-transition transition-[stroke-dashoffset,stroke] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-medium text-ink-muted">
              السعر الحالي للفرد
            </span>
            <span
              className="tabular-nums mt-1 text-4xl font-bold tracking-tight text-ink"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {formatUsdFromCents(pricing.activePriceCents)}
            </span>
            {pricing.discountPercent > 0 ? (
              <span className="tabular-nums mt-1.5 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-bold text-accent">
                خصم {pricing.discountPercent}% عن المفرّق (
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
              {claimedUnits} / {maxUnits} جيران منضمين
            </span>
          </div>
        </div>

        {/* Tier Ladder + Neighborhood Savings */}
        <div className="space-y-3">
          <div className="space-y-2">
            {tiers.map((tier, idx) => {
              const nextTierMin = tiers[idx + 1]?.minUnits;
              const rangeLabel =
                nextTierMin !== undefined
                  ? `${tier.minUnits} – ${nextTierMin - 1} جيران`
                  : `${tier.minUnits} – ${maxUnits} جيران (سعر الجملة الكامل)`;
              const isUnlocked = claimedUnits >= tier.minUnits;
              const isCurrent = pricing.activeTierIndex === idx;

              return (
                <div
                  key={tier.id}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition-colors duration-200 ${
                    isCurrent
                      ? "border-brand bg-brand text-canvas"
                      : isUnlocked
                        ? "border-brand/30 bg-surface-subtle text-ink"
                        : "border-border bg-canvas/60 text-ink-muted"
                  }`}
                >
                  <div className="flex items-center gap-2">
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
              إجمالي ما وفّره الحي حتى اللحظة
            </span>
            <span className="tabular-nums text-lg font-bold text-brand">
              {formatUsdFromCents(pricing.totalNeighborhoodSavedCents)}
            </span>
          </div>

          {pricing.nextTier !== null ? (
            <p className="tabular-nums text-xs font-medium text-accent">
              ينقص {pricing.nextTier.unitsRemaining} جيران فقط لينخفض السعر على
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
              onClick={() => setClaimedUnits(initialClaimedUnits)}
              disabled={claimedUnits === initialClaimedUnits}
              className="pressable inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:border-brand/40 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              إعادة
            </button>
            <button
              type="button"
              onClick={() =>
                setClaimedUnits((prev) => Math.min(maxUnits, prev + 1))
              }
              disabled={isFull}
              className="pressable inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-surface hover:opacity-95 disabled:opacity-50"
            >
              {isFull ? "اكتملت الحملة (10/10)" : "+ انضم كجار جديد لحملة الحي"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
