"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  FileCheck2,
  MapPin,
  PackageOpen,
  RefreshCw,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import {
  CATEGORY_LABELS,
  SYRIAN_CITIES,
} from "@/features/pools/schemas";
import type {
  VerifiedSupplierServiceView,
  VerifiedSupplierView,
} from "@/features/suppliers/schemas";
import { fetchVerifiedSuppliers } from "@/features/suppliers/ui/suppliers-client";
import type { PoolCategory } from "@/types/contracts";

type CategoryFilter = PoolCategory | "ALL";

const CATEGORY_FILTER_OPTIONS: readonly CategoryFilter[] = [
  "ALL",
  "SOLAR",
  "FUEL",
  "GROCERIES",
  "UNIVERSITY",
];

function getLowestTierPriceCents(service: VerifiedSupplierServiceView): number {
  if (service.tiers.length === 0) {
    return service.basePriceCents;
  }
  return service.tiers.reduce(
    (min, tier) => (tier.priceCents < min ? tier.priceCents : min),
    service.basePriceCents
  );
}

function getSavingsPercent(baseCents: number, lowestCents: number): number {
  if (baseCents <= 0 || lowestCents >= baseCents) {
    return 0;
  }
  return Math.round(((baseCents - lowestCents) / baseCents) * 100);
}

function SuppliersLoadingSkeleton() {
  return (
    <div
      className="mt-8 space-y-6"
      aria-busy="true"
      aria-label="جاري تحميل قائمة المورّدين الموثّقين"
    >
      {[1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-border bg-surface p-6"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-6 w-56 rounded-lg bg-surface-subtle" />
                <div className="h-6 w-36 rounded-full bg-gold-soft" />
              </div>
              <div className="h-4 w-72 rounded bg-surface-subtle" />
              <div className="h-4 w-full max-w-xl rounded bg-surface-subtle" />
            </div>
            <div className="flex gap-2">
              <div className="h-7 w-16 rounded-full bg-surface-subtle" />
              <div className="h-7 w-16 rounded-full bg-surface-subtle" />
            </div>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div className="h-64 rounded-xl bg-surface-subtle" />
            <div className="h-64 rounded-xl bg-surface-subtle" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SuppliersDirectory() {
  const [suppliers, setSuppliers] = useState<VerifiedSupplierView[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedCity, setSelectedCity] = useState<string>("الكل");
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("ALL");

  const loadSuppliers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchVerifiedSuppliers();
      setSuppliers(
        data.filter((supplier) => supplier.verificationStatus === "APPROVED")
      );
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "تعذّر تحميل قائمة المورّدين الموثّقين حالياً"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSuppliers();
  }, [loadSuppliers]);

  const availableCities = useMemo(() => {
    const citySet = new Set<string>(SYRIAN_CITIES);
    for (const supplier of suppliers) {
      for (const city of supplier.citiesCovered) {
        citySet.add(city);
      }
    }
    return ["الكل", ...Array.from(citySet)];
  }, [suppliers]);

  const filteredSuppliers = useMemo(() => {
    return suppliers
      .filter((supplier) => {
        if (selectedCity === "الكل") {
          return true;
        }
        return supplier.citiesCovered.includes(selectedCity);
      })
      .map((supplier) => {
        const matchingServices = supplier.services.filter((service) => {
          if (selectedCategory === "ALL") {
            return true;
          }
          return service.category === selectedCategory;
        });
        return {
          ...supplier,
          services: matchingServices,
        };
      })
      .filter((supplier) => supplier.services.length > 0);
  }, [suppliers, selectedCity, selectedCategory]);

  const totalOffersCount = useMemo(
    () =>
      filteredSuppliers.reduce(
        (sum, supplier) => sum + supplier.services.length,
        0
      ),
    [filteredSuppliers]
  );

  const hasActiveFilters =
    selectedCity !== "الكل" || selectedCategory !== "ALL";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 lg:flex-row lg:items-end">
        <div className="max-w-3xl space-y-3">
          <h1 className="text-3xl font-bold leading-[1.2] text-ink sm:text-4xl">
            المورّدون الموثّقون قانونياً وعروض الجملة للأحياء
          </h1>
          <p className="text-base leading-relaxed text-ink-muted">
            تتحقق إدارة جِوار من السجل التجاري والتراخيص الرسمية لكل مورّد قبل
            اعتماد عروضه. اختر العرض المناسب لاحتياجات حيك وافتح جمعية بسعر
            الجملة المتدرّج.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/suppliers/register"
            className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
          >
            <Building2 className="h-4 w-4 text-brand" />
            هل أنت مورّد؟ سجّل شركتك للتوثيق
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-ink-muted">
              تصفية حسب المدينة المخدومة
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {availableCities.map((city) => {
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
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-ink-muted">
              تصفية حسب الفئة
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_FILTER_OPTIONS.map((category) => {
                const active = selectedCategory === category;
                const label =
                  category === "ALL"
                    ? "كل الفئات"
                    : CATEGORY_LABELS[category];
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`pressable rounded-full border px-3.5 py-1.5 text-xs font-semibold sm:text-sm ${
                      active
                        ? "border-accent bg-accent-soft text-ink"
                        : "border-border bg-canvas text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {!isLoading && errorMessage === null && suppliers.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs font-medium text-ink-muted">
            <span className="tabular-nums">
              عرض <strong className="text-ink">{filteredSuppliers.length}</strong>{" "}
              مورّدين معتمدين و{" "}
              <strong className="text-ink">{totalOffersCount}</strong> عروض جملة
              متاحة
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCity("الكل");
                  setSelectedCategory("ALL");
                }}
                className="pressable text-xs font-semibold text-accent hover:underline"
              >
                إعادة ضبط الفلاتر
              </button>
            )}
          </div>
        )}
      </div>

      {/* State 1: Loading Skeleton */}
      {isLoading && <SuppliersLoadingSkeleton />}

      {/* State 2: Error + Retry */}
      {!isLoading && errorMessage !== null && (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-danger/30 bg-surface p-8 text-center sm:p-10"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-ink">
            تعذّر تحميل دليل المورّدين الموثّقين
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
            {errorMessage}
          </p>
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => void loadSuppliers()}
              className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
            >
              <RefreshCw className="h-4 w-4" />
              إعادة المحاولة
            </button>
          </div>
        </div>
      )}

      {/* State 3: Empty State */}
      {!isLoading &&
        errorMessage === null &&
        filteredSuppliers.length === 0 && (
          <div className="mt-8 rounded-2xl border border-border bg-surface p-10 text-center sm:p-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle text-ink-muted">
              <PackageOpen className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-ink">
              {hasActiveFilters
                ? "لا توجد عروض مورّدين تطابق التصفية المختارة"
                : "لا يوجد مورّدون موثّقون متاحون حالياً"}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-muted">
              {hasActiveFilters
                ? "جرّب اختيار مدينة أخرى أو استعرض جميع الفئات المتاحة لدى المورّدين المعتمدين."
                : "تتم مراجعة طلبات المورّدين الجدد من الإدارة قبل نشر عروضهم هنا."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCity("الكل");
                    setSelectedCategory("ALL");
                  }}
                  className="pressable rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
                >
                  عرض جميع المورّدين
                </button>
              )}
              <Link
                href="/suppliers/register"
                className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-canvas px-5 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
              >
                <Building2 className="h-4 w-4 text-brand" />
                تقديم طلب اعتماد كمورّد
              </Link>
            </div>
          </div>
        )}

      {/* State 4: Success — Verified Suppliers & Wholesale Offerings */}
      {!isLoading && errorMessage === null && filteredSuppliers.length > 0 && (
        <div className="mt-8 space-y-8">
          {filteredSuppliers.map((supplier) => (
            <section
              key={supplier.id}
              aria-labelledby={`supplier-${supplier.id}`}
              className="rounded-2xl border border-border bg-surface p-5 sm:p-7"
            >
              {/* Supplier Legal Identity Header */}
              <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 lg:flex-row lg:items-start">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2
                      id={`supplier-${supplier.id}`}
                      className="text-xl font-bold text-ink sm:text-2xl"
                    >
                      {supplier.companyName}
                    </h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold-soft px-3 py-1 text-xs font-bold text-ink">
                      <ShieldCheck className="h-4 w-4 text-gold" />
                      مورّد موثّق قانونياً
                    </span>
                  </div>

                  <p className="max-w-3xl text-sm leading-relaxed text-ink-muted">
                    {supplier.bio}
                  </p>

                  <div className="inline-flex items-center gap-2 rounded-xl bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink">
                    <FileCheck2 className="h-4 w-4 shrink-0 text-brand" />
                    <span>{supplier.verifiedDocsSummary}</span>
                  </div>
                </div>

                {/* Cities Covered */}
                <div className="shrink-0 space-y-1.5 lg:text-end">
                  <span className="block text-xs font-semibold text-ink-muted">
                    المدن المخدومة
                  </span>
                  <div className="flex flex-wrap gap-1.5 lg:justify-end">
                    {supplier.citiesCovered.map((city) => (
                      <span
                        key={city}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-canvas px-2.5 py-1 text-xs font-semibold text-ink"
                      >
                        <MapPin className="h-3 w-3 text-accent" />
                        {city}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Wholesale Service Catalog */}
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {supplier.services.map((service) => {
                  const sortedTiers = [...service.tiers].sort(
                    (a, b) => a.minUnits - b.minUnits
                  );
                  const lowestPriceCents = getLowestTierPriceCents(service);
                  const maxDiscount = getSavingsPercent(
                    service.basePriceCents,
                    lowestPriceCents
                  );

                  return (
                    <article
                      key={service.id}
                      className="flex flex-col overflow-hidden rounded-xl border border-border bg-canvas/50"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
                        <Image
                          src={service.imageUrl}
                          alt={service.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="object-cover"
                        />
                        <div className="absolute top-3 start-3 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-surface/95 px-2.5 py-1 text-xs font-semibold text-ink">
                            <Tag className="h-3 w-3 text-brand" />
                            {CATEGORY_LABELS[service.category]}
                          </span>
                          {maxDiscount > 0 && (
                            <span className="tabular-nums rounded-full border border-accent/50 bg-accent-soft px-2.5 py-1 text-xs font-bold text-ink">
                              وفّر {maxDiscount}%
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
                            <span>الوحدة: {service.unitLabel}</span>
                            <span className="tabular-nums">
                              سقف الحملة: {service.maxUnits} حصة
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-lg font-bold leading-snug text-ink">
                            {service.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                            {service.description}
                          </p>
                        </div>

                        <div className="mt-5 space-y-4 border-t border-border pt-4">
                          {/* Retail vs Lowest Wholesale Price */}
                          <div className="flex items-baseline justify-between gap-4">
                            <div>
                              <span className="block text-xs font-medium text-ink-muted">
                                سعر المفرّق الإفرادي
                              </span>
                              <span className="tabular-nums text-base font-semibold text-ink-muted line-through">
                                {formatUsdFromCents(service.basePriceCents)}
                              </span>
                            </div>
                            <div className="text-end">
                              <span className="block text-xs font-medium text-ink-muted">
                                أقل شريحة جملة للحي
                              </span>
                              <span className="tabular-nums text-2xl font-bold text-brand">
                                {formatUsdFromCents(lowestPriceCents)}
                              </span>
                            </div>
                          </div>

                          {/* Transparent Price Tiers */}
                          {sortedTiers.length > 0 && (
                            <div className="rounded-xl border border-border bg-surface p-3">
                              <span className="mb-2 block text-xs font-semibold text-ink-muted">
                                شرائح التسعير الجماعي المعتمدة
                              </span>
                              <div className="grid grid-cols-3 gap-2">
                                {sortedTiers.map((tier, index) => {
                                  const isLowest =
                                    index === sortedTiers.length - 1;
                                  return (
                                    <div
                                      key={tier.id}
                                      className={`rounded-lg px-2.5 py-2 text-center ${
                                        isLowest
                                          ? "border border-brand/30 bg-surface-subtle"
                                          : "bg-canvas"
                                      }`}
                                    >
                                      <span className="tabular-nums block text-[11px] font-medium text-ink-muted">
                                        من {tier.minUnits} حصص
                                      </span>
                                      <span
                                        className={`tabular-nums mt-0.5 block text-sm font-bold ${
                                          isLowest ? "text-brand" : "text-ink"
                                        }`}
                                      >
                                        {formatUsdFromCents(tier.priceCents)}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <Link
                            href={`/create?serviceId=${encodeURIComponent(service.id)}`}
                            className="pressable flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover"
                          >
                            افتح جمعية لحيك من هذا العرض
                            <ArrowLeft className="h-4 w-4" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Secondary Footer Callout for Prospective Suppliers */}
      <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-surface-subtle/60 p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-ink">
            هل تملك شركة أو مستودع توزيع مرخّص؟
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            قدّم أوراقك الرسمية ليتم اعتمادك من الإدارة واستقبال طلبات أحياء
            كاملة دفعة واحدة بدون تكاليف تسويق.
          </p>
        </div>
        <Link
          href="/suppliers/register"
          className="pressable inline-flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-brand hover:border-brand/50"
        >
          <Building2 className="h-4 w-4" />
          تسجيل مورّد جديد
        </Link>
      </div>
    </div>
  );
}
