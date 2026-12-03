"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  ShieldCheck,
  ArrowLeft,
  Users,
  FileCheck2,
  GitMerge,
  TicketCheck,
  Search,
} from "lucide-react";
import { LivePriceDropRing } from "@/modules/pools/ui/LivePriceDropRing";
import {
  HERO_DEMO_TIERS,
  PROTOTYPE_POOLS,
} from "@/modules/pools/data/prototype-pools";
import { formatUsdFromCents } from "@/lib/pricing";
import type { PoolCategory } from "@/types/contracts";

const CATEGORY_LABELS: Record<PoolCategory | "ALL", string> = {
  ALL: "كل الاحتياجات",
  SOLAR: "طاقة شمسية",
  FUEL: "تدفئة ومازوت",
  GROCERIES: "مونة البيت",
  UNIVERSITY: "مستلزمات جامعية",
};

const CITIES = ["الكل", "حلب", "دمشق", "حمص", "اللاذقية"] as const;

export function HomeShowcase() {
  const [selectedCity, setSelectedCity] = useState<string>("الكل");
  const [selectedCategory, setSelectedCategory] = useState<
    PoolCategory | "ALL"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredPools = PROTOTYPE_POOLS.filter((pool) => {
    const matchesCity = selectedCity === "الكل" || pool.city === selectedCity;
    const matchesCategory =
      selectedCategory === "ALL" || pool.category === selectedCategory;
    const normalizedQuery = searchQuery.trim();
    const matchesQuery =
      normalizedQuery.length === 0 ||
      pool.title.includes(normalizedQuery) ||
      pool.neighborhood.includes(normalizedQuery) ||
      pool.supplierName.includes(normalizedQuery);

    return matchesCity && matchesCategory && matchesQuery;
  });

  return (
    <div>
      {/* Hero Section: One clear focal point — Story + Live Price-Drop Ring */}
      <section className="border-b border-border bg-gradient-to-b from-surface-subtle/60 to-canvas">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-8 lg:py-16">
          <div className="space-y-6">
            <h1 className="text-3xl font-bold leading-[1.2] tracking-tight text-ink sm:text-5xl">
              اشترِ لحارتك بسعر الجملة، وكل جار ينضم يخفّض السعر على الجميع
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
              بدل فوضى مجموعات الواتساب وأسعار المفرّق المرتفعة، تجمّع{" "}
              <strong className="font-semibold text-ink">جِوار</strong> طلبات
              سكان الحي الواحد على الطاقة الشمسية والمازوت والمونة مباشرة من{" "}
              <strong className="font-semibold text-ink">
                مورّدين مرخّصين وموثّقين قانونياً
              </strong>{" "}
              مع تسليم موحّد بكود استلام خاص.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#pools"
                className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-semibold text-canvas hover:bg-brand-hover sm:text-base"
              >
                استكشف جمعيات حيك الآن
                <ArrowLeft className="h-4 w-4" />
              </a>
              <Link
                href="/create"
                className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3.5 text-sm font-semibold text-ink hover:border-brand/50 sm:text-base"
              >
                افتح جمعية من مورّد معتمد
              </Link>
            </div>

            {/* Crisp Ledger Strip (Not a hero-metric template) */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-5 text-xs font-medium text-ink-muted sm:text-sm">
              <span className="inline-flex items-center gap-1.5 text-ink">
                <ShieldCheck className="h-4 w-4 text-brand" />
                مستندات المورّدين مفحوصة من الإدارة
              </span>
              <span className="inline-flex items-center gap-1.5 text-ink">
                <GitMerge className="h-4 w-4 text-accent" />
                منع تكرار الجمعيات في نفس الحي تلقائياً
              </span>
              <span className="inline-flex items-center gap-1.5 text-ink">
                <TicketCheck className="h-4 w-4 text-gold" />
                كود استلام فريد JW-XXXX عند التسليم
              </span>
            </div>
          </div>

          {/* Signature UX Hook Centerpiece */}
          <div>
            <LivePriceDropRing
              title="بطارية طاقة شمسية 200Ah — حملة الحي"
              neighborhoodLabel="حلب · حي الشهباء"
              supplierName="شركة النور (موثّق قانونياً)"
              unitLabel="بطارية 200Ah"
              basePriceCents={9500}
              maxUnits={10}
              initialClaimedUnits={6}
              tiers={HERO_DEMO_TIERS}
              interactiveDemo
            />
          </div>
        </div>
      </section>

      {/* Architectural Process Ledger (Horizontal Continuous Flow, Not Equal Icon Cards) */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid divide-y divide-border lg:grid-cols-3 lg:divide-x lg:divide-y-0 lg:divide-x-reverse">
            <div className="flex items-start gap-4 pb-6 lg:pb-0 lg:pe-8">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-brand">
                <FileCheck2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">
                  مورّدون بترخيص قانوني موثّق فقط
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  يرفع المورّد سجله التجاري ورخصته الرسمية وتراجعها الإدارة قبل
                  السماح بإدراج أي سلعة في كتالوج الجمعيات.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 py-6 lg:px-8 lg:py-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <GitMerge className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">
                  حارس ذكي يمنع تشتيت جيران الحي الواحد
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  إذا حاول جار فتح جمعية جديدة وكانت هناك جمعية مفتوحة لنفس
                  الغرض في حيه، يوجّهه النظام للانضمام إليها فوراً ليكتمل العدد
                  أسرع.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 pt-6 lg:ps-8 lg:pt-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
                <TicketCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">
                  توصيل واحد لنقطة الحي بكود استلام
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  عند اكتمال العدد يُقفل السعر على أقل شريحة، ويصل الطلب لنقطة
                  معتمدة بالحي ليُسلَّم عبر مطابقة كود{" "}
                  <code className="font-mono text-xs text-ink">JW-4829</code>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Neighborhood Pools Explorer */}
      <section id="pools" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">
              جمعيات الأحياء المفتوحة الآن
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
              اختر مدينتك وحيك لترى الجمعيات النشطة القريبة من الاكتمال.
            </p>
          </div>
          <Link
            href="/suppliers"
            className="pressable inline-flex items-center gap-1.5 self-start rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-brand hover:border-brand/50"
          >
            <ShieldCheck className="h-4 w-4" />
            تصفح قائمة المورّدين المعتمدين
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="mt-6 rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {CITIES.map((city) => {
                const active = selectedCity === city;
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setSelectedCity(city)}
                    className={`pressable rounded-full px-3.5 py-1.5 text-xs font-semibold sm:text-sm ${
                      active
                        ? "bg-brand text-canvas"
                        : "bg-surface-subtle text-ink hover:bg-border/60"
                    }`}
                  >
                    {city}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(Object.keys(CATEGORY_LABELS) as Array<PoolCategory | "ALL">).map(
                (cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`pressable rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                        active
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border bg-canvas text-ink-muted hover:text-ink"
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  );
                }
              )}
            </div>

            <div className="relative min-w-[230px]">
              <label htmlFor="pool-search" className="sr-only">
                ابحث باسم الحي أو السلعة
              </label>
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="pool-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالحي أو السلعة..."
                className="w-full rounded-xl border border-border bg-canvas py-2 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted"
              />
            </div>
          </div>
        </div>

        {/* Pool Listings */}
        {filteredPools.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border bg-surface p-12 text-center">
            <p className="text-lg font-bold text-ink">
              لا توجد جمعية مفتوحة تطابق هذا البحث في الحي حالياً
            </p>
            <p className="mt-1.5 text-sm text-ink-muted">
              يمكنك أن تكون أول جار يفتح جمعية لحيك باختيار عرض من أحد المورّدين
              المعتمدين.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCity("الكل");
                  setSelectedCategory("ALL");
                  setSearchQuery("");
                }}
                className="pressable rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink"
              >
                إظهار كل الجمعيات
              </button>
              <Link
                href="/create"
                className="pressable rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas"
              >
                افتح جمعية لحيك الآن
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {filteredPools.map((pool) => {
              const fillPercent = Math.min(
                100,
                Math.round((pool.claimedUnits / pool.maxUnits) * 100)
              );

              return (
                <article
                  key={pool.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-brand/50"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
                    <Image
                      src={pool.imageUrl}
                      alt={pool.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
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
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
                        <span className="inline-flex items-center gap-1 text-brand font-semibold">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {pool.supplierName}
                        </span>
                        <span className="tabular-nums">
                          الوحدة: {pool.unitLabel}
                        </span>
                      </div>

                      <h3 className="mt-2 text-lg font-bold leading-snug text-ink sm:text-xl">
                        {pool.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                        {pool.description}
                      </p>
                    </div>

                    <div className="mt-5 space-y-4 border-t border-border pt-4">
                      {/* Price Comparison Row */}
                      <div className="flex items-baseline justify-between gap-4">
                        <div>
                          <span className="block text-xs font-medium text-ink-muted">
                            السعر الحالي لكل جار
                          </span>
                          <div className="mt-0.5 flex items-baseline gap-2">
                            <span className="tabular-nums text-2xl font-bold text-ink">
                              {formatUsdFromCents(pool.pricing.activePriceCents)}
                            </span>
                            <span className="tabular-nums text-sm text-ink-muted line-through">
                              {formatUsdFromCents(pool.basePriceCents)}
                            </span>
                          </div>
                        </div>

                        <div className="text-end">
                          <span className="block text-xs font-medium text-ink-muted">
                            هدف الجملة الكامل
                          </span>
                          <span className="tabular-nums text-lg font-bold text-brand">
                            {formatUsdFromCents(
                              pool.pricing.lowestTierPriceCents
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Completion Meter */}
                      <div>
                        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                          <span className="tabular-nums inline-flex items-center gap-1 text-ink">
                            <Users className="h-3.5 w-3.5 text-brand" />
                            انضم {pool.claimedUnits} من أصل {pool.maxUnits} جيران
                          </span>
                          <span className="tabular-nums text-accent">
                            {pool.pricing.nextTier !== null
                              ? `باقي ${pool.pricing.nextTier.unitsRemaining} لهبوط السعر التالي`
                              : "أقل سعر جملة مفعّل!"}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                          <div
                            className="h-full rounded-full bg-brand transition-all duration-300"
                            style={{ width: `${fillPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <span className="tabular-nums text-xs font-semibold text-ink-muted">
                          وفّر الحي حتى الآن:{" "}
                          <strong className="text-brand">
                            {formatUsdFromCents(
                              pool.pricing.totalNeighborhoodSavedCents
                            )}
                          </strong>
                        </span>
                        <Link
                          href={`/pools/${pool.slug}`}
                          className="pressable inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-canvas hover:bg-brand-hover sm:text-sm"
                        >
                          انضم لحملة الحي
                          <ArrowLeft className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
