"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  X,
} from "lucide-react";
import { HeroPhoneShowcase } from "@/modules/pools/ui/HeroPhoneShowcase";
import { PoolCard, PoolCardSkeleton } from "@/modules/pools/ui/PoolCard";
import {
  CATEGORY_LABELS,
  PoolCategorySchema,
  SYRIAN_CITIES,
  fetchPublicPools,
} from "@/modules/pools/ui/public-api";
import type { PoolCategory, PoolSummaryCardContract } from "@/types/contracts";

type CategoryFilter = PoolCategory | "ALL";

const CATEGORY_FILTERS: readonly CategoryFilter[] = [
  "ALL",
  "SOLAR",
  "FUEL",
  "GROCERIES",
  "UNIVERSITY",
];

const CATEGORY_FILTER_LABELS: Readonly<Record<CategoryFilter, string>> = {
  ALL: "كل الاحتياجات",
  ...CATEGORY_LABELS,
};

const CITY_FILTERS: readonly string[] = ["الكل", ...SYRIAN_CITIES];

const NEIGHBORHOOD_SUGGESTIONS: readonly string[] = [
  "حي الشهباء",
  "المزة",
  "حي الإنشاءات",
  "المشروع السابع",
  "الفرقان",
  "باب توما",
  "الوعر",
  "الزراعة",
];

type PoolsLoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; pools: PoolSummaryCardContract[] };

function parseCityParam(raw: string | null): string {
  if (raw === null) {
    return "الكل";
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : "الكل";
}

function parseCategoryParam(raw: string | null): CategoryFilter {
  if (raw === null) {
    return "ALL";
  }
  const parsed = PoolCategorySchema.safeParse(raw.trim().toUpperCase());
  return parsed.success ? parsed.data : "ALL";
}

export function HomeShowcase() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();

  const urlCity = parseCityParam(searchParams.get("city"));
  const urlNeighborhood = (searchParams.get("neighborhood") ?? "").trim();
  const urlCategory = parseCategoryParam(searchParams.get("category"));
  const urlQ = (searchParams.get("q") ?? "").trim();

  const [neighborhoodInput, setNeighborhoodInput] =
    useState<string>(urlNeighborhood);
  const [queryInput, setQueryInput] = useState<string>(urlQ);
  const [retryNonce, setRetryNonce] = useState<number>(0);
  const [loadState, setLoadState] = useState<PoolsLoadState>({
    status: "loading",
  });

  useEffect(() => {
    setNeighborhoodInput(urlNeighborhood);
  }, [urlNeighborhood]);

  useEffect(() => {
    setQueryInput(urlQ);
  }, [urlQ]);

  function replaceUrlParams(overrides: {
    city?: string;
    neighborhood?: string;
    category?: CategoryFilter;
    q?: string;
  }) {
    const nextCity = (overrides.city ?? urlCity).trim();
    const nextNeighborhood = (
      overrides.neighborhood ?? neighborhoodInput
    ).trim();
    const nextCategory = overrides.category ?? urlCategory;
    const nextQ = (overrides.q ?? queryInput).trim();

    const params = new URLSearchParams();
    if (nextCity.length > 0 && nextCity !== "الكل") {
      params.set("city", nextCity);
    }
    if (nextNeighborhood.length > 0) {
      params.set("neighborhood", nextNeighborhood);
    }
    if (nextCategory !== "ALL") {
      params.set("category", nextCategory);
    }
    if (nextQ.length > 0) {
      params.set("q", nextQ);
    }

    const nextQs = params.toString();
    if (nextQs === searchParamsString) {
      return;
    }

    const target = nextQs.length > 0 ? `${pathname}?${nextQs}` : pathname;
    router.replace(target, { scroll: false });
  }

  useEffect(() => {
    const trimmedNeighborhood = neighborhoodInput.trim();
    const trimmedQuery = queryInput.trim();

    if (trimmedNeighborhood === urlNeighborhood && trimmedQuery === urlQ) {
      return;
    }

    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParamsString);
      if (trimmedNeighborhood.length > 0) {
        params.set("neighborhood", trimmedNeighborhood);
      } else {
        params.delete("neighborhood");
      }
      if (trimmedQuery.length > 0) {
        params.set("q", trimmedQuery);
      } else {
        params.delete("q");
      }

      const nextQs = params.toString();
      if (nextQs !== searchParamsString) {
        const target = nextQs.length > 0 ? `${pathname}?${nextQs}` : pathname;
        router.replace(target, { scroll: false });
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    neighborhoodInput,
    queryInput,
    urlNeighborhood,
    urlQ,
    searchParamsString,
    pathname,
    router,
  ]);

  useEffect(() => {
    let cancelled = false;
    setLoadState({ status: "loading" });

    void fetchPublicPools({
      city: urlCity === "الكل" ? undefined : urlCity,
      neighborhood: urlNeighborhood.length > 0 ? urlNeighborhood : undefined,
      category: urlCategory === "ALL" ? undefined : urlCategory,
      q: urlQ.length > 0 ? urlQ : undefined,
    })
      .then((results) => {
        if (!cancelled) {
          setLoadState({ status: "success", pools: results });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const message =
            error instanceof Error && error.message.length > 0
              ? error.message
              : "تعذّر تحميل جمعيات الأحياء حالياً. يرجى المحاولة مرة أخرى.";
          setLoadState({ status: "error", message });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [urlCity, urlNeighborhood, urlCategory, urlQ, retryNonce]);

  function handleResetFilters() {
    setNeighborhoodInput("");
    setQueryInput("");
    if (searchParamsString.length > 0) {
      router.replace(pathname, { scroll: false });
    }
  }

  const hasActiveFilters =
    urlCity !== "الكل" ||
    urlNeighborhood.length > 0 ||
    urlCategory !== "ALL" ||
    urlQ.length > 0 ||
    neighborhoodInput.trim().length > 0 ||
    queryInput.trim().length > 0;

  return (
    <div>
      {/* Section 1 — Editorial 2-Column Hero */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h1 className="text-4xl font-extrabold leading-[1.3] tracking-tight text-ink sm:text-5xl">
              سوا بالحي..
              <br />
              <span className="text-brand">السعر أرخص</span> للجميع
            </h1>

            <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
              تجمع جوار طلبات الجيران لشراء الأساسيات بسعر الجملة.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#active-pools"
                className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-surface hover:bg-brand-hover active:scale-[0.97] sm:text-base"
              >
                استكشف الجمعيات
                <ArrowLeft className="h-4 w-4" />
              </a>
              <Link
                href="/create"
                className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3.5 text-sm font-semibold text-ink hover:border-brand/50 active:scale-[0.97] sm:text-base"
              >
                افتح جمعية لحيك
              </Link>
            </div>

            <p className="mt-3 text-xs font-medium text-ink-muted">
              انضم لجيرانك ووفّر حتى 30%
            </p>
          </div>

          <div className="lg:col-span-7">
            <HeroPhoneShowcase />
          </div>
        </div>
      </section>

      {/* Section 2 — Clean "كيف بيشتغل جوار" Section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div>
          <h2 className="text-2xl font-bold text-ink sm:text-3xl">
            كيف بيشتغل جوار
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
            ثلاث خطوات بسيطة لتحصل على سعر الجملة مع جيرانك.
          </p>
        </div>

        <div className="mt-6 rounded-3xl border border-border bg-surface p-6 sm:p-8 lg:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h3 className="text-xl font-bold text-ink sm:text-2xl">
                  ابحث عن حيك
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  اختر الجمعية الأقرب لك وانضم بكبسة زر.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-bold tabular-nums text-surface">
                    1
                  </div>
                  <h4 className="text-sm font-bold text-ink">
                    اختر حيك وحملتك
                  </h4>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    تصفح جمعيات المورّدين الموثّقين.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-bold tabular-nums text-surface">
                    2
                  </div>
                  <h4 className="text-sm font-bold text-ink">
                    انضم لينزل السعر
                  </h4>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    كل جار جديد يخفض السعر للكل.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-bold tabular-nums text-surface">
                    3
                  </div>
                  <h4 className="text-sm font-bold text-ink">
                    استلم بكود JW-XXXX
                  </h4>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    تسليم موحّد من نقطة الحي.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-brand/20 bg-brand/[0.06] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                    <MapPin className="h-4 w-4 text-brand" />
                    نقطة استلام حي الشهباء
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-gold-soft px-2.5 py-0.5 text-xs font-bold text-ink">
                    <ShieldCheck className="h-3 w-3 text-gold" />
                    مورّد موثّق قانونياً
                  </span>
                </div>

                <div className="rounded-xl border-2 border-dashed border-brand/40 bg-surface px-4 py-3 text-center">
                  <span className="text-xs text-ink-muted">
                    كود الاستلام الموحّد
                  </span>
                  <p
                    dir="ltr"
                    className="mt-1 font-mono tabular-nums text-2xl font-extrabold tracking-wider text-brand"
                  >
                    JW-4829
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
                  <span>بطارية شمسية 200Ah</span>
                  <span className="tabular-nums text-brand font-bold">
                    $70 · سعر الجملة
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3 — Active Neighborhood Pools (`id="active-pools"`) */}
      <section
        id="active-pools"
        className="mx-auto max-w-7xl px-4 py-10 pb-20 sm:px-6 lg:px-8 lg:py-14"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">
              حملات الأحياء المفتوحة
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
              اختر مدينتك وحيك للانضمام لحملة جيرانك.
            </p>
          </div>
          <Link
            href="/suppliers"
            className="pressable inline-flex items-center gap-1.5 self-start rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-brand hover:border-brand/50"
          >
            <ShieldCheck className="h-4 w-4" />
            المورّدون الموثّقون
          </Link>
        </div>

        {/* Single-row compact URL-synced filter bar */}
        <div className="mt-6 rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="تصفية حسب المدينة"
              className="flex flex-wrap items-center gap-2"
            >
              {CITY_FILTERS.map((city) => {
                const active = urlCity === city;
                return (
                  <button
                    key={city}
                    type="button"
                    aria-pressed={active}
                    onClick={() => replaceUrlParams({ city })}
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

            <div className="hidden lg:block h-6 w-px bg-border shrink-0" />

            <div
              role="group"
              aria-label="تصفية حسب الفئة"
              className="flex flex-wrap items-center gap-2"
            >
              {CATEGORY_FILTERS.map((cat) => {
                const active = urlCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => replaceUrlParams({ category: cat })}
                    className={`pressable rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                      active
                        ? "border-accent bg-accent-soft text-ink"
                        : "border-border bg-canvas text-ink-muted hover:text-ink"
                    }`}
                  >
                    {CATEGORY_FILTER_LABELS[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-3 border-t border-border/80 pt-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="neighborhood-filter" className="sr-only">
                تصفية حسب الحي
              </label>
              <MapPin className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" />
              <input
                id="neighborhood-filter"
                type="text"
                list="jiwar-neighborhood-suggestions"
                value={neighborhoodInput}
                onChange={(e) => setNeighborhoodInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    replaceUrlParams({ neighborhood: neighborhoodInput });
                  }
                }}
                placeholder="اختر أو اكتب اسم الحي (مثال: الشهباء، المزة)..."
                className="w-full rounded-xl border border-border bg-canvas py-2.5 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted"
              />
              <datalist id="jiwar-neighborhood-suggestions">
                {NEIGHBORHOOD_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div className="relative flex-1">
              <label htmlFor="pool-search" className="sr-only">
                ابحث باسم السلعة أو المورّد أو الحي
              </label>
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="pool-search"
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    replaceUrlParams({ q: queryInput });
                  }
                }}
                placeholder="ابحث بالسلعة أو المورّد أو الحي..."
                className="w-full rounded-xl border border-border bg-canvas py-2.5 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="pressable inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-4 py-2.5 text-xs font-semibold text-ink hover:border-brand/40 sm:text-sm"
              >
                <X className="h-4 w-4 text-accent" />
                مسح الفلاتر
              </button>
            )}
          </div>
        </div>

        {/* Clean 3-Column Pool Cards Grid with 4 States */}
        {loadState.status === "loading" && (
          <div
            aria-busy="true"
            aria-label="جاري تحميل جمعيات الأحياء"
            className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            <PoolCardSkeleton />
            <PoolCardSkeleton />
            <PoolCardSkeleton />
          </div>
        )}

        {loadState.status === "error" && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-danger/30 bg-surface p-10 text-center"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-danger">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-ink">
              تعذّر جلب حملات الأحياء
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              {loadState.message}
            </p>
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={() => setRetryNonce((prev) => prev + 1)}
                className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-surface hover:bg-brand-hover"
              >
                <RotateCcw className="h-4 w-4" />
                إعادة المحاولة
              </button>
            </div>
          </div>
        )}

        {loadState.status === "success" && loadState.pools.length === 0 && (
          <div className="mt-6 rounded-2xl border border-border bg-surface p-10 text-center sm:p-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-ink-muted">
              <SearchX className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-ink">
              لا توجد جمعية مفتوحة تطابق هذا البحث في الحي حالياً.
            </h3>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="pressable inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/40"
                >
                  <RotateCcw className="h-4 w-4" />
                  إعادة ضبط الفلاتر
                </button>
              )}
              <Link
                href="/create"
                className="pressable inline-flex items-center gap-1.5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-surface hover:bg-brand-hover"
              >
                افتح جمعية لحيك الآن
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}

        {loadState.status === "success" && loadState.pools.length > 0 && (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loadState.pools.map((pool) => (
              <PoolCard key={pool.id} pool={pool} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
