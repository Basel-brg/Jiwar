import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CalendarClock, Lock, MapPin, Truck } from "lucide-react";
import { listPools } from "@/modules/pools/server/queries";
import { formatUsdFromCents } from "@/lib/pricing";
import { STATUS_LABELS } from "@/modules/pools/ui/public-api";

export async function AwaitingDeliveryPoolsSection() {
  const [lockedPools, shippingPools] = await Promise.all([
    listPools({ status: "LOCKED" }),
    listPools({ status: "SHIPPING" }),
  ]);

  const awaitingPools = [...shippingPools, ...lockedPools];

  return (
    <section
      aria-label="التجمعات المكتملة في انتظار التوصيل"
      className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 lg:px-8"
    >
      <div className="border-t border-border pt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              التجمّعات المكتملة في انتظار التوصيل
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              حملات الأحياء التي اكتمل عدد حصصها وتم تثبيت سعر الجملة النهائي لها وهي
              الآن قيد التجهيز أو الشحن لنقاط الاستلام.
            </p>
          </div>
          <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold-soft px-3 py-1 text-xs font-bold text-gold">
            <Truck className="h-3.5 w-3.5" />
            {awaitingPools.length} تجمّعات بانتظار التوصيل
          </span>
        </div>

        {awaitingPools.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-sm text-ink-muted">
              لا توجد تجمّعات مكتملة بانتظار التوصيل في هذه اللحظة — جميع الحملات
              الحالية إما مفتوحة للانضمام أو تم تسليمها بالكامل.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {awaitingPools.map((pool) => {
              const isShipping = pool.status === "SHIPPING";
              return (
                <article
                  key={pool.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start gap-3.5">
                      <div className="relative aspect-[16/10] w-24 shrink-0 overflow-hidden rounded-xl bg-surface-subtle">
                        <Image
                          src={pool.imageUrl}
                          alt={pool.title}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-ink-muted">
                            {pool.supplierName}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                              isShipping
                                ? "border-brand/30 bg-brand/10 text-brand"
                                : "border-gold/30 bg-gold-soft text-gold"
                            }`}
                          >
                            {isShipping ? (
                              <Truck className="h-3 w-3" />
                            ) : (
                              <Lock className="h-3 w-3" />
                            )}
                            {STATUS_LABELS[pool.status]}
                          </span>
                        </div>
                        <h3 className="mt-1 truncate text-base font-bold text-ink">
                          {pool.title}
                        </h3>
                        <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                          {pool.city} — {pool.neighborhood} ({pool.pickupPoint})
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-subtle/60 p-3 text-xs">
                      <div>
                        <span className="block text-ink-muted">اكتمال الحصص</span>
                        <span className="tabular-nums mt-0.5 block font-bold text-ink">
                          {pool.claimedUnits} / {pool.maxUnits} {pool.unitLabel}
                        </span>
                      </div>
                      <div>
                        <span className="block text-ink-muted">السعر النهائي المثبّت</span>
                        <span className="tabular-nums mt-0.5 block font-bold text-brand">
                          {formatUsdFromCents(pool.pricing.activePriceCents)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5">
                    <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                      <CalendarClock className="h-3.5 w-3.5 text-brand" />
                      {isShipping ? "الشحنة في الطريق للحي" : "بانتظار تحديد موعد التوصيل"}
                    </span>
                    <Link
                      href={`/pools/${pool.slug}`}
                      className="pressable inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover"
                    >
                      تفاصيل التوصيل
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
