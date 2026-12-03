"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Flame,
  GraduationCap,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBasket,
  Sun,
} from "lucide-react";
import { calculatePoolPricing, formatUsdFromCents } from "@/lib/pricing";
import { HERO_DEMO_TIERS } from "@/modules/pools/data/prototype-pools";

const BASE_PRICE_CENTS = 9500;
const MAX_UNITS = 10;
const INITIAL_UNITS = 6;

export function HeroPhoneShowcase() {
  const [claimedUnits, setClaimedUnits] = useState<number>(INITIAL_UNITS);

  const pricing = calculatePoolPricing(
    BASE_PRICE_CENTS,
    HERO_DEMO_TIERS,
    claimedUnits
  );
  const isFull = claimedUnits >= MAX_UNITS;

  // SVG Ring calculations
  const size = 152;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = Math.min(Math.max(claimedUnits / MAX_UNITS, 0), 1);
  const dashOffset = circumference * (1 - progressRatio);

  const handleJoin = () => {
    if (claimedUnits < MAX_UNITS) {
      setClaimedUnits((prev) => Math.min(prev + 1, MAX_UNITS));
    }
  };

  const handleReset = () => {
    setClaimedUnits(INITIAL_UNITS);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-surface-subtle/80 p-6 sm:p-8 lg:p-10">
      <style>{`
        @keyframes jiwarFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-jiwar-float {
            animation: none !important;
          }
        }
      `}</style>

      {/* Floating Category Chips */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden hidden sm:block">
        <div
          className="animate-jiwar-float absolute top-4 start-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm pointer-events-auto"
          style={{ animation: "jiwarFloat 4.8s ease-in-out infinite", animationDelay: "0s" }}
        >
          <Sun className="size-3.5 text-gold" />
          <span>طاقة شمسية</span>
        </div>

        <div
          className="animate-jiwar-float absolute top-4 end-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm pointer-events-auto"
          style={{ animation: "jiwarFloat 4.8s ease-in-out infinite", animationDelay: "1.2s" }}
        >
          <Flame className="size-3.5 text-accent" />
          <span>مازوت</span>
        </div>

        <div
          className="animate-jiwar-float absolute bottom-6 start-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm pointer-events-auto"
          style={{ animation: "jiwarFloat 4.8s ease-in-out infinite", animationDelay: "2.4s" }}
        >
          <ShoppingBasket className="size-3.5 text-brand" />
          <span>مونة</span>
        </div>

        <div
          className="animate-jiwar-float absolute bottom-6 end-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm pointer-events-auto"
          style={{ animation: "jiwarFloat 4.8s ease-in-out infinite", animationDelay: "3.6s" }}
        >
          <GraduationCap className="size-3.5 text-brand" />
          <span>لوازم جامعية</span>
        </div>
      </div>

      {/* Minimalist CSS Smartphone Frame */}
      <div className="relative z-10 mx-auto w-full max-w-[300px] rounded-[2.5rem] border-[7px] border-ink bg-surface p-3.5 shadow-[0_24px_60px_-20px_rgba(22,36,30,0.28)]">
        {/* Speaker Notch */}
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-border" />

        {/* Tiny App Bar */}
        <div className="mb-3 flex items-center justify-between text-xs">
          <span className="font-bold text-ink">جوار · حي الشهباء</span>
          <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-gold-soft px-2 py-0.5 text-[10px] font-semibold text-ink">
            <ShieldCheck className="size-3 text-gold" />
            موثّق
          </span>
        </div>

        {/* Emerald Header Card with SVG Ring */}
        <div className="relative rounded-2xl bg-brand p-4 text-surface shadow-md">
          <div className="relative mx-auto flex flex-col items-center justify-center" style={{ width: size, height: size }}>
            <svg className="absolute inset-0 size-full -rotate-90" width={size} height={size}>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={isFull ? "#E8824F" : "#7FC4A6"}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                className="transition-[stroke-dashoffset,stroke] duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
              />
            </svg>

            {/* Center Content */}
            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="tabular-nums text-3xl font-extrabold text-surface">
                {formatUsdFromCents(pricing.activePriceCents)}
              </span>
              <span className="mt-0.5 tabular-nums text-[11px] font-medium text-surface/85">
                {claimedUnits} / {MAX_UNITS} حصص
              </span>
            </div>
          </div>
        </div>

        {/* Compact Horizontal 3-Tier Price Track */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {HERO_DEMO_TIERS.map((tier, index) => {
            const isTierActive = pricing.activeTierIndex === index;
            const isUnlocked = claimedUnits >= tier.minUnits;

            return (
              <div
                key={tier.id}
                className={`flex flex-col items-center justify-center rounded-xl border p-2 text-center transition-all ${
                  isTierActive
                    ? "border-brand bg-brand/15 text-brand font-bold shadow-sm"
                    : isUnlocked
                    ? "border-border/80 bg-surface-subtle text-ink font-semibold"
                    : "border-border/50 bg-surface text-ink-muted opacity-70"
                }`}
              >
                <span className="tabular-nums text-xs">
                  {formatUsdFromCents(tier.priceCents)}
                </span>
                <span className="mt-0.5 text-[10px] text-ink-muted">
                  {index === 0 ? "1+" : index === 1 ? "4+" : "8+"}
                </span>
              </div>
            );
          })}
        </div>

        {/* Interactive Action Area */}
        <div className="mt-3">
          {!isFull ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleJoin}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-3.5 py-2.5 text-xs font-bold text-surface transition-transform hover:bg-brand-hover active:scale-[0.97]"
              >
                <Plus className="size-4" />
                <span>انضم كجار جديد</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={claimedUnits === INITIAL_UNITS}
                aria-label="إعادة ضبط"
                className="flex items-center justify-center rounded-xl border border-border bg-surface p-2.5 text-ink-muted transition-colors hover:bg-surface-subtle disabled:opacity-40"
              >
                <RotateCcw className="size-4" />
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-success/30 bg-success/15 p-3 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-success">
                <CheckCircle2 className="size-4 text-success" />
                <span>تم انضمامك!</span>
              </div>
              <div className="mt-1 flex items-center justify-center gap-2 text-[11px]">
                <span dir="ltr" className="font-mono tabular-nums font-extrabold text-brand">
                  JW-4829
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink underline underline-offset-2 hover:text-brand"
                >
                  <RotateCcw className="size-3" />
                  <span>إعادة التجربة</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
