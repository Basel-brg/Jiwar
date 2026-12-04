"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  X,
} from "lucide-react";
import { HeroPhoneShowcase } from "@/features/pools/ui/HeroPhoneShowcase";
import { PoolCard, PoolCardSkeleton } from "@/features/pools/ui/PoolCard";
import {
  CATEGORY_LABELS,
  PoolCategorySchema,
  SYRIAN_CITIES,
} from "@/features/pools/schemas";
import { fetchPublicPools } from "@/features/pools/ui/pools-client";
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

const TIMELINE_STEPS: readonly { title: string; text: string }[] = [
  {
    title: "ابحث عن حيك",
    text: "اختر الجمعية الأقرب لك وانضم بكبسة زر.",
  },
  {
    title: "كود استلام فريد",
    text: "ابحث عن الجوار القريب منك هو أول خطوة لتسعير الجملة.",
  },
  {
    title: "استلم طلبك من نقطة الحي",
    text: "تسليم موحّد من نقطة الحي بكود JW-XXXXXXXX الخاص بك.",
  },
];

const CARD_STEPS: readonly string[] = [
  "ابحث عن جمعية مفتوحة في حيك",
  "انضم لينزل السعر للجميع",
  "استلم من نقطة الحي بكودك",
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

export interface HomeShowcaseProps {
  /** "full" = landing page (hero + how-it-works + pools); "pools" = pools browser only. */
  variant?: "full" | "pools";
}

export function HomeShowcase({ variant = "full" }: HomeShowcaseProps) {
  const isPoolsOnly = variant === "pools";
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

  function handleHeroSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    replaceUrlParams({ neighborhood: neighborhoodInput });
    document
      .getElementById("active-pools")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div>
      {!isPoolsOnly && (
        <>
          {/* Section 1 — Hero (cream) */}
          <section className="bg-canvas">
            <div className="mx-auto max-w-7xl px-4 pb-10 pt-2 sm:px-6 lg:px-8 lg:pb-0 lg:pt-10">
              <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-12">
                <div className="order-last lg:order-first lg:pb-10">
                  <h1 className="text-3xl font-extrabold leading-[1.3] tracking-tight text-ink sm:text-5xl">
                    سوا بالحي..
                    <br />
                    <span className="whitespace-nowrap">السعر أرخص للجميع</span>
                  </h1>

                  <p className="mt-4 hidden text-base leading-relaxed text-ink sm:text-lg lg:block">
                    جوار يجمع طلبات الجيران لشراء الأساسيات بسعر الجملة.
                  </p>

                  <form
                    onSubmit={handleHeroSearchSubmit}
                    role="search"
                    className="mt-6 space-y-3 lg:hidden"
                  >
                    <div className="relative">
                      <label
                        htmlFor="hero-neighborhood-search"
                        className="sr-only"
                      >
                        ابحث عن حيك
                      </label>
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
                      />
                      <input
                        id="hero-neighborhood-search"
                        type="text"
                        list="jiwar-neighborhood-suggestions"
                        value={neighborhoodInput}
                        onChange={(e) => setNeighborhoodInput(e.target.value)}
                        placeholder="ابحث عن حيك"
                        className="w-full rounded-xl border border-border bg-surface py-3.5 ps-11 pe-4 text-sm text-ink placeholder:text-ink-muted"
                      />
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          كود استلام فريد
                        </p>
                        <p
                          dir="ltr"
                          className="mt-0.5 text-start font-mono text-base font-bold tabular-nums text-ink"
                        >
                          JW-XXXXXXXX
                        </p>
                      </div>
                      <ChevronDown
                        aria-hidden="true"
                        className="h-4 w-4 text-ink-muted"
                      />
                    </div>

                    <button
                      type="submit"
                      className="pressable w-full rounded-xl bg-brand px-6 py-3.5 text-base font-bold text-surface hover:bg-brand-hover"
                    >
                      استكشف الجمعيات
                    </button>
                  </form>

                  <a
                    href="#active-pools"
                    className="pressable mt-7 hidden w-fit items-center rounded-xl bg-brand px-8 py-3.5 text-base font-bold text-surface hover:bg-brand-hover lg:inline-flex"
                  >
                    استكشف الجمعيات
                  </a>

                  <p className="mt-3 text-center text-xs font-medium text-ink lg:text-start lg:ps-4">
                    انضم لجيرانك ووفر أكثر
                  </p>
                </div>

                <div className="order-first lg:order-last lg:self-end">
                  <HeroPhoneShowcase />
                </div>
              </div>
            </div>
          </section>

          {/* Section 2 — "كيف بيشتغل جوار" (white) */}
          <section className="bg-surface">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
              <div>
                <h2 className="sr-only text-3xl font-bold text-ink lg:not-sr-only lg:text-4xl">
                  كيف بيشتغل جوار
                </h2>
                <p className="mt-2 hidden max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base lg:block">
                  نجمع طلبات الجيران في جمعية واحدة، فنشتري الأساسيات بسعر
                  الجملة ويصير السعر أرخص على الجميع.
                </p>
              </div>

              {/* Mobile: vertical timeline */}
              <ol className="relative lg:hidden">
                {TIMELINE_STEPS.map((step, index) => (
                  <li
                    key={step.title}
                    className="relative flex gap-3 pb-7 last:pb-0"
                  >
                    {index < TIMELINE_STEPS.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 start-[15px] top-9 border-s-2 border-dashed border-border"
                      />
                    )}
                    <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-brand">
                      <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-bold text-ink">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                        {step.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              {/* Desktop: bordered card */}
              <div className="mt-8 hidden overflow-hidden rounded-3xl border border-border bg-surface lg:grid lg:grid-cols-2">
                <div className="flex flex-col justify-center p-10">
                  <h3 className="text-3xl font-bold text-ink">ابحث عن حيك</h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
                    ابحث عن الجوار القريب منك هو أول خطوة.
                  </p>

                  <ol className="mt-8 grid grid-cols-3 gap-4">
                    {CARD_STEPS.map((text, index) => (
                      <li key={text} className="space-y-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-subtle text-sm font-bold tabular-nums text-ink">
                          {index + 1}
                        </span>
                        <p className="text-xs leading-relaxed text-ink">
                          {text}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="relative min-h-[320px]">
                  <Image
                    src="/images/home/neighbors-sharing-mouneh.webp"
                    alt="جيران بحارة شامية يتشاركون كراتين المونة فيها خضار وخبز وزيت ومي"
                    fill
                    sizes="(min-width: 1024px) 640px, 100vw"
                    className="rounded-3xl object-cover p-3"
                  />
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Section 3 — Active Neighborhood Pools (`id="active-pools"`) */}
      <section
        id="active-pools"
        className="mx-auto max-w-7xl px-4 py-10 pb-20 sm:px-6 lg:px-8 lg:py-14"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            {isPoolsOnly ? (
              <h1 className="text-2xl font-bold text-ink sm:text-3xl">
                حملات الأحياء المفتوحة
              </h1>
            ) : (
              <h2 className="text-2xl font-bold text-ink sm:text-3xl">
                حملات الأحياء المفتوحة
              </h2>
            )}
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
