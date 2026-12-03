import type { ReactNode } from "react";
import {
  Armchair,
  BatteryCharging,
  CheckCircle2,
  ShoppingBasket,
  Sun,
  Truck,
} from "lucide-react";

interface FloatingTileProps {
  className: string;
  delay: string;
  label: string;
  children: ReactNode;
}

function FloatingTile({ className, delay, label, children }: FloatingTileProps) {
  return (
    <div
      className={`animate-jiwar-float absolute flex flex-col items-center justify-center gap-0.5 rounded-2xl border border-border/70 bg-surface p-2.5 shadow-[0_10px_28px_-12px_rgba(22,36,30,0.12)] ${className}`}
      style={{ animationDelay: delay }}
    >
      {children}
      {label.length > 0 && (
        <span className="text-[10px] font-bold text-ink">{label}</span>
      )}
    </div>
  );
}

function HandIllustration() {
  return (
    <svg
      viewBox="0 0 320 220"
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 z-0 mx-auto h-auto w-[88%]"
    >
      <path
        d="M70 220 C 78 150 96 110 130 96 L 200 96 C 232 110 250 150 256 220 Z"
        fill="#EBC3A3"
      />
      <path
        d="M70 220 C 78 170 92 140 112 122 L 112 220 Z"
        fill="#E0B08C"
        opacity="0.7"
      />
      <rect x="96" y="70" width="26" height="70" rx="13" fill="#EBC3A3" />
      <rect x="228" y="82" width="26" height="62" rx="13" fill="#E3B898" />
    </svg>
  );
}

export function HeroPhoneShowcase() {
  return (
    <div className="relative mx-auto h-[420px] w-full max-w-[460px] sm:h-[460px]">
      <HandIllustration />

      {/* CSS phone frame */}
      <div className="absolute left-1/2 top-2 z-10 h-[360px] w-[190px] -translate-x-1/2 rounded-[2rem] border-[6px] border-ink bg-surface p-2 shadow-[0_24px_60px_-20px_rgba(22,36,30,0.28)] sm:h-[390px] sm:w-[205px]">
        <div className="mx-auto mb-2 h-3 w-14 rounded-full bg-ink" />

        <div className="rounded-xl bg-brand px-3 py-4 text-center text-surface">
          <CheckCircle2
            aria-hidden="true"
            className="mx-auto size-9 rounded-full bg-surface text-brand"
            strokeWidth={2.5}
          />
          <p className="mt-2 text-base font-extrabold">تم انضمامك!</p>
          <p
            dir="ltr"
            className="mt-1 font-mono text-lg font-extrabold tabular-nums tracking-wider text-accent-on-brand"
          >
            JW-XXXX
          </p>
        </div>

        <div className="mt-3 space-y-2">
          <div className="rounded-lg bg-accent-on-brand px-2 py-2 text-center text-[11px] font-bold text-ink">
            كود استلام فريد
          </div>
          <div className="rounded-lg border border-border bg-surface px-2 py-2 text-center text-[11px] font-semibold text-ink">
            انضم لجيرانك
          </div>
        </div>
      </div>

      <FloatingTile
        className="end-0 top-6 sm:end-2"
        delay="0s"
        label=""
      >
        <BatteryCharging aria-hidden="true" className="size-9 text-brand" />
      </FloatingTile>
      <FloatingTile className="start-0 top-0 sm:start-2" delay="0.8s" label="">
        <Sun aria-hidden="true" className="size-9 text-gold" />
      </FloatingTile>
      <FloatingTile
        className="start-0 top-[38%] sm:start-2"
        delay="1.6s"
        label="مونة"
      >
        <ShoppingBasket aria-hidden="true" className="size-9 text-accent" />
      </FloatingTile>
      <FloatingTile className="end-0 top-[48%] sm:end-2" delay="2.2s" label="">
        <Truck aria-hidden="true" className="size-9 text-brand-light" />
      </FloatingTile>
      <FloatingTile className="start-4 bottom-4 sm:start-8" delay="3s" label="">
        <Armchair aria-hidden="true" className="size-9 text-ink-muted" />
      </FloatingTile>
    </div>
  );
}
