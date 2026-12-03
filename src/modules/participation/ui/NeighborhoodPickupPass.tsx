"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  MapPin,
  MessageCircle,
  PackageCheck,
  PlusCircle,
  ShieldCheck,
  Stamp,
  TicketCheck,
  ArrowLeft,
} from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import {
  STATUS_LABELS,
  type PickupPassReceipt,
} from "@/modules/pools/ui/public-api";

interface NeighborhoodPickupPassProps {
  receipt: PickupPassReceipt;
  canBookAnother?: boolean;
  onBookAnother?: () => void;
}

export function NeighborhoodPickupPass({
  receipt,
  canBookAnother = false,
  onBookAnother,
}: NeighborhoodPickupPassProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const [copyError, setCopyError] = useState<boolean>(false);
  const [origin, setOrigin] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (!copied && !copyError) {
      return;
    }
    const timer = window.setTimeout(() => {
      setCopied(false);
      setCopyError(false);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [copied, copyError]);

  async function handleCopyCode() {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(receipt.pickupCode);
        setCopyError(false);
        setCopied(true);
        return;
      }
      setCopyError(true);
    } catch {
      setCopyError(true);
    }
  }

  const poolPath = `/pools/${encodeURIComponent(receipt.poolSlug)}`;
  const shareUrl = origin.length > 0 ? `${origin}${poolPath}` : poolPath;
  const whatsappText = [
    `مرحباً جيران ${receipt.neighborhood} (${receipt.city})!`,
    `انضممت الآن إلى جمعية "${receipt.poolTitle}" على منصة جِوار لتخفيض السعر على الجميع بسعر الجملة.`,
    `كل جار ينضم يخفض السعر تلقائياً لكل الحي — انضم عبر الرابط:`,
    shareUrl,
  ].join("\n");
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const totalCostCents = receipt.units * receipt.activePriceCents;
  const savedPerUnitCents = Math.max(
    0,
    receipt.basePriceCents - receipt.activePriceCents
  );

  return (
    <section
      aria-label="تذكرة استلام الحي المختومة"
      className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_10px_28px_-12px_rgba(22,36,30,0.12)]"
    >
      {/* Top Mercantile Header */}
      <div className="border-b border-border bg-surface-subtle/70 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/10 text-success">
              <TicketCheck className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                تذكرة استلام الحي المختومة
              </h2>
              <p className="text-xs font-medium text-ink-muted">
                وثيقة حجز رسمية — {STATUS_LABELS[receipt.poolStatus]}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft px-3 py-1 text-xs font-bold text-gold">
            <Stamp className="h-3.5 w-3.5" />
            حجز موثّق
          </span>
        </div>
      </div>

      {/* Pickup Code Stamp Block */}
      <div className="px-5 py-5 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-gold/35 bg-gold-soft/45 px-4 py-4 text-center sm:flex-row sm:text-start">
          <div>
            <span className="block text-xs font-semibold text-ink-muted">
              كود الاستلام الخاص بك (أبرزه للمورّد عند نقطة الحي)
            </span>
            <p
              dir="ltr"
              className="font-mono tabular-nums mt-1 text-3xl font-bold tracking-wider text-ink sm:text-4xl"
            >
              {receipt.pickupCode}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="pressable inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-brand/50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-success" />
                <span className="text-success">تم نسخ الكود</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-brand" />
                <span>نسخ الكود</span>
              </>
            )}
          </button>
        </div>

        {copyError && (
          <p className="mt-2 text-xs font-medium text-danger">
            تعذّر النسخ التلقائي؛ يرجى حفظ الكود{" "}
            <code className="font-mono tabular-nums font-bold">
              {receipt.pickupCode}
            </code>{" "}
            يدوياً.
          </p>
        )}

        {/* Ledger Details */}
        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3.5 text-sm">
          <div>
            <dt className="text-xs font-medium text-ink-muted">اسم الجار</dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {receipt.neighborName}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-ink-muted">رقم التواصل</dt>
            <dd
              dir="ltr"
              className="font-mono tabular-nums mt-0.5 text-start font-semibold text-ink"
            >
              {receipt.maskedPhone}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-ink-muted">
              الكمية المحجوزة
            </dt>
            <dd className="tabular-nums mt-0.5 font-semibold text-ink">
              {receipt.units} × {receipt.unitLabel}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-ink-muted">
              السعر الحالي للوحدة
            </dt>
            <dd className="tabular-nums mt-0.5 flex items-baseline gap-1.5 font-bold text-brand">
              <span>{formatUsdFromCents(receipt.activePriceCents)}</span>
              {savedPerUnitCents > 0 && (
                <span className="text-xs font-normal text-ink-muted line-through">
                  {formatUsdFromCents(receipt.basePriceCents)}
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      {/* Perforated Tear Line with Semicircular Side Notches */}
      <div className="relative flex items-center py-1">
        <span
          aria-hidden="true"
          className="absolute -start-3 h-6 w-6 rounded-full border border-border bg-canvas"
        />
        <div className="w-full border-t-2 border-dashed border-border" />
        <span
          aria-hidden="true"
          className="absolute -end-3 h-6 w-6 rounded-full border border-border bg-canvas"
        />
      </div>

      {/* Pickup Point, Supplier Seal & Actions */}
      <div className="space-y-4 px-5 py-5 sm:px-6">
        <div className="space-y-2.5 rounded-xl border border-border bg-canvas/70 p-3.5 text-xs">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div>
              <span className="block font-medium text-ink-muted">
                نقطة الاستلام في {receipt.city} · {receipt.neighborhood}
              </span>
              <span className="mt-0.5 block text-sm font-semibold text-ink">
                {receipt.pickupPoint}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-border pt-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
            <span className="font-medium text-ink-muted">المورّد الموثّق:</span>
            <span className="font-bold text-ink">{receipt.supplierName}</span>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-2.5">
            <span className="font-medium text-ink-muted">
              الإجمالي التقديري لحصتك
            </span>
            <span className="tabular-nums text-base font-bold text-ink">
              {formatUsdFromCents(totalCostCents)}
            </span>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="pressable inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-canvas hover:bg-brand-hover sm:text-sm"
          >
            <MessageCircle className="h-4 w-4" />
            شارك جيران الحي عبر واتساب
          </a>

          <Link
            href={`/track?code=${encodeURIComponent(receipt.pickupCode)}`}
            className="pressable inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-brand/50 sm:text-sm"
          >
            <PackageCheck className="h-4 w-4 text-gold" />
            تتبّع حالة التوصيل
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </div>

        {canBookAnother && onBookAnother !== undefined && (
          <button
            type="button"
            onClick={onBookAnother}
            className="pressable flex w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-4 py-2 text-xs font-semibold text-ink hover:border-brand/40"
          >
            <PlusCircle className="h-3.5 w-3.5 text-brand" />
            تسجيل حجز إضافي لجار آخر في نفس الجمعية
          </button>
        )}
      </div>
    </section>
  );
}
