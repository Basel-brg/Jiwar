"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  FileCheck2,
  GitMerge,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  TicketCheck,
  X,
} from "lucide-react";
import { LivePriceDropRing } from "@/modules/pools/ui/LivePriceDropRing";
import { PoolCard, PoolCardSkeleton } from "@/modules/pools/ui/PoolCard";
import { HERO_DEMO_TIERS } from "@/modules/pools/data/prototype-pools";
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
      {/* Hero Section: Story + Interactive Live Price-Drop Ring */}
      <section className="border-b border-border bg-surface-subtle/45">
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

      {/* Architectural Process Ledger (Horizontal Continuous Flow) */}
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
                  <code className="tabular-nums font-mono text-xs text-ink">
                    JW-XXXX
                  </code>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Neighborhood Pools Explorer */}
      <section
        id="pools"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
      >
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
            تصفح قائمة المورّدين الموثّقين
          </Link>
        </div>

        {/* URL-Synced Filter Bar */}
        <div className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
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
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-canvas text-ink-muted hover:text-ink"
                    }`}
                  >
                    {CATEGORY_FILTER_LABELS[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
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

        {/* 4 Mandatory States: Loading Skeleton | Error + Retry | Empty | Success */}
        {loadState.status === "loading" && (
          <div
            aria-busy="true"
            aria-label="جاري تحميل جمعيات الأحياء"
            className="mt-8 grid gap-6 md:grid-cols-2"
          >
            <PoolCardSkeleton />
            <PoolCardSkeleton />
            <PoolCardSkeleton />
            <PoolCardSkeleton />
          </div>
        )}

        {loadState.status === "error" && (
          <div
            role="alert"
            className="mt-8 rounded-2xl border border-danger/30 bg-surface p-10 text-center"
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
                className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
              >
                <RotateCcw className="h-4 w-4" />
                إعادة المحاولة
              </button>
            </div>
          </div>
        )}

        {loadState.status === "success" && loadState.pools.length === 0 && (
          <div className="mt-8 rounded-2xl border border-border bg-surface p-10 text-center sm:p-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-ink-muted">
              <SearchX className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-ink">
              لا توجد جمعية مفتوحة تطابق هذا البحث في الحي حالياً
            </h3>
            <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-ink-muted">
              يمكنك إعادة ضبط الفلاتر لعرض جميع الحملات النشطة، أو أن تكون أول
              جار يفتح جمعية لحيك باختيار عرض من أحد المورّدين الموثّقين.
            </p>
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
                className="pressable inline-flex items-center gap-1.5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
              >
                افتح جمعية لحيك الآن
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}

        {loadState.status === "success" && loadState.pools.length > 0 && (
          <>
            <div className="mt-6 flex items-center justify-between text-xs font-medium text-ink-muted sm:text-sm">
              <span className="tabular-nums">
                عرض {loadState.pools.length} جمعية نشطة
              </span>
              {urlCity !== "الكل" && (
                <span>
                  المدينة المختارة:{" "}
                  <strong className="text-ink">{urlCity}</strong>
                </span>
              )}
            </div>
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              {loadState.pools.map((pool) => (
                <PoolCard key={pool.id} pool={pool} />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
