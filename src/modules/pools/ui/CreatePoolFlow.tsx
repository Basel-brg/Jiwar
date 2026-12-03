"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Info,
  Loader2,
  Lock,
  MapPin,
  PackageOpen,
  PartyPopper,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import { SameNeighborhoodAlertCard } from "@/modules/participation/ui/SameNeighborhoodAlertCard";
import {
  CATEGORY_LABELS,
  CreatePoolInputSchema,
  SYRIAN_CITIES,
  checkNeighborhoodDuplicatePool,
  fetchVerifiedSuppliers,
  submitCreatePool,
  type DuplicatePoolCheckResult,
  type VerifiedSupplierServiceView,
  type VerifiedSupplierView,
} from "@/modules/pools/ui/public-api";
import type { PoolSummaryCardContract } from "@/types/contracts";

interface FieldErrors {
  serviceId?: string;
  city?: string;
  neighborhood?: string;
  pickupPoint?: string;
}

function getLowestTierPriceCents(service: VerifiedSupplierServiceView): number {
  if (service.tiers.length === 0) {
    return service.basePriceCents;
  }
  return service.tiers.reduce(
    (min, tier) => (tier.priceCents < min ? tier.priceCents : min),
    service.basePriceCents
  );
}

export function CreatePoolFlowSkeleton() {
  return (
    <div
      className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="جاري تجهيز نموذج فتح جمعية الحي"
    >
      <div className="animate-pulse space-y-6">
        <div className="space-y-3 border-b border-border pb-6">
          <div className="h-9 w-72 rounded-xl bg-surface-subtle" />
          <div className="h-4 w-full max-w-xl rounded bg-surface-subtle" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
            <div className="h-12 w-full rounded-xl bg-surface-subtle" />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="h-12 rounded-xl bg-surface-subtle" />
              <div className="h-12 rounded-xl bg-surface-subtle" />
            </div>
            <div className="h-24 w-full rounded-xl bg-surface-subtle" />
            <div className="h-12 w-48 rounded-xl bg-surface-subtle" />
          </div>
          <div className="h-80 rounded-2xl border border-border bg-surface p-6">
            <div className="h-40 w-full rounded-xl bg-surface-subtle" />
            <div className="mt-4 h-6 w-3/4 rounded bg-surface-subtle" />
            <div className="mt-3 h-20 w-full rounded-xl bg-surface-subtle" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CreatePoolFlow() {
  const searchParams = useSearchParams();
  const initialServiceIdParam = searchParams.get("serviceId") ?? "";

  const [suppliers, setSuppliers] = useState<VerifiedSupplierView[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [neighborhood, setNeighborhood] = useState<string>("");
  const [pickupPoint, setPickupPoint] = useState<string>("");
  const [confirmDistinctService, setConfirmDistinctService] =
    useState<boolean>(false);

  const [isCheckingDuplicate, setIsCheckingDuplicate] =
    useState<boolean>(false);
  const [duplicateCheckError, setDuplicateCheckError] = useState<string | null>(
    null
  );
  const [duplicateResult, setDuplicateResult] =
    useState<DuplicatePoolCheckResult | null>(null);
  const duplicateRequestIdRef = useRef<number>(0);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [createdPool, setCreatedPool] =
    useState<PoolSummaryCardContract | null>(null);

  const allServices = useMemo<VerifiedSupplierServiceView[]>(
    () => suppliers.flatMap((supplier) => supplier.services),
    [suppliers]
  );

  const loadVerifiedCatalog = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchVerifiedSuppliers();
      const approved = data.filter(
        (supplier) =>
          supplier.verificationStatus === "APPROVED" &&
          supplier.services.length > 0
      );
      setSuppliers(approved);

      const servicesList = approved.flatMap((s) => s.services);
      if (servicesList.length > 0) {
        const matchedFromUrl =
          initialServiceIdParam.length > 0
            ? servicesList.find((srv) => srv.id === initialServiceIdParam)
            : undefined;
        const defaultService = matchedFromUrl ?? servicesList[0];
        if (defaultService !== undefined) {
          setSelectedServiceId((prev) => {
            if (
              prev.length > 0 &&
              servicesList.some((srv) => srv.id === prev)
            ) {
              return prev;
            }
            return defaultService.id;
          });
          setCity((prev) => {
            const targetCities =
              defaultService.citiesCovered.length > 0
                ? defaultService.citiesCovered
                : SYRIAN_CITIES;
            if (prev.length > 0 && targetCities.includes(prev)) {
              return prev;
            }
            return targetCities[0] ?? SYRIAN_CITIES[0] ?? "";
          });
        }
      }
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "تعذّر تحميل عروض المورّدين الموثّقين حالياً"
      );
    } finally {
      setIsLoading(false);
    }
  }, [initialServiceIdParam]);

  useEffect(() => {
    void loadVerifiedCatalog();
  }, [loadVerifiedCatalog]);

  const selectedService = useMemo(
    () => allServices.find((srv) => srv.id === selectedServiceId),
    [allServices, selectedServiceId]
  );

  const availableCitiesForService = useMemo(() => {
    if (
      selectedService !== undefined &&
      selectedService.citiesCovered.length > 0
    ) {
      return selectedService.citiesCovered;
    }
    return SYRIAN_CITIES;
  }, [selectedService]);

  const handleServiceChange = (nextServiceId: string) => {
    setSelectedServiceId(nextServiceId);
    setConfirmDistinctService(false);
    setSubmitError(null);
    setFieldErrors((prev) => ({ ...prev, serviceId: undefined }));

    const nextService = allServices.find((srv) => srv.id === nextServiceId);
    if (nextService !== undefined) {
      const covered =
        nextService.citiesCovered.length > 0
          ? nextService.citiesCovered
          : SYRIAN_CITIES;
      if (!covered.includes(city)) {
        setCity(covered[0] ?? "");
      }
    }
  };

  // Same-Neighborhood Guard (Live Debounced Check ~300ms)
  useEffect(() => {
    const trimmedCity = city.trim();
    const trimmedNeighborhood = neighborhood.trim();
    const trimmedServiceId = selectedServiceId.trim();

    if (
      trimmedCity.length < 2 ||
      trimmedNeighborhood.length < 2 ||
      trimmedServiceId.length < 2
    ) {
      duplicateRequestIdRef.current += 1;
      setIsCheckingDuplicate(false);
      setDuplicateCheckError(null);
      setDuplicateResult(null);
      return;
    }

    const requestId = duplicateRequestIdRef.current + 1;
    duplicateRequestIdRef.current = requestId;
    setIsCheckingDuplicate(true);
    setDuplicateCheckError(null);

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const result = await checkNeighborhoodDuplicatePool({
            city: trimmedCity,
            neighborhood: trimmedNeighborhood,
            serviceId: trimmedServiceId,
          });
          if (duplicateRequestIdRef.current !== requestId) {
            return;
          }
          setDuplicateResult(result);
        } catch (err: unknown) {
          if (duplicateRequestIdRef.current !== requestId) {
            return;
          }
          setDuplicateCheckError(
            err instanceof Error
              ? err.message
              : "تعذّر فحص الجمعيات القائمة في الحي"
          );
          setDuplicateResult(null);
        } finally {
          if (duplicateRequestIdRef.current === requestId) {
            setIsCheckingDuplicate(false);
          }
        }
      })();
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [city, neighborhood, selectedServiceId]);

  const isBlockedByExactDuplicate =
    duplicateResult?.hasActivePool === true &&
    duplicateResult.matchKind === "EXACT_SERVICE";

  const needsCategoryConfirmation =
    duplicateResult?.hasActivePool === true &&
    duplicateResult.matchKind === "SAME_CATEGORY" &&
    !confirmDistinctService;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }

    setSubmitError(null);
    setFieldErrors({});

    const parsed = CreatePoolInputSchema.safeParse({
      serviceId: selectedServiceId,
      city,
      neighborhood,
      pickupPoint,
      confirmDistinctService: confirmDistinctService ? true : undefined,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "serviceId" && nextErrors.serviceId === undefined) {
          nextErrors.serviceId = issue.message;
        } else if (key === "city" && nextErrors.city === undefined) {
          nextErrors.city = issue.message;
        } else if (
          key === "neighborhood" &&
          nextErrors.neighborhood === undefined
        ) {
          nextErrors.neighborhood = issue.message;
        } else if (
          key === "pickupPoint" &&
          nextErrors.pickupPoint === undefined
        ) {
          nextErrors.pickupPoint = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    if (isBlockedByExactDuplicate) {
      setSubmitError(
        "يوجد جمعية مفتوحة حالياً لنفس العرض في هذا الحي. يمكنك الانضمام إليها مباشرة لتخفيض السعر أسرع."
      );
      return;
    }

    if (needsCategoryConfirmation) {
      setSubmitError(
        "يرجى الانضمام للجمعية المفتوحة في حيك أو تأكيد رغبتك بفتح عرض مختلف من مربع التأكيد أدناه."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitCreatePool(parsed.data);

      if (!result.ok) {
        const resolvedMatchKind =
          duplicateResult?.hasActivePool === true &&
          duplicateResult.existingPool?.id === result.existingPool.id
            ? duplicateResult.matchKind
            : selectedService !== undefined &&
                result.existingPool.category === selectedService.category &&
                result.existingPool.supplierId !== selectedService.supplierId
              ? "SAME_CATEGORY"
              : "EXACT_SERVICE";

        setDuplicateResult({
          hasActivePool: true,
          matchKind: resolvedMatchKind,
          message: result.message,
          existingPool: result.existingPool,
        });
        setSubmitError(result.message);
        return;
      }

      setCreatedPool(result.pool);
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "حدث خطأ أثناء إنشاء جمعية الحي، يرجى المحاولة مجدداً"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // State 1: Loading Skeleton
  if (isLoading) {
    return <CreatePoolFlowSkeleton />;
  }

  // State 2: Error + Retry
  if (loadError !== null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-surface p-8 text-center sm:p-10"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-ink">
            تعذّر تحميل عروض المورّدين المعتمدين
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
            {loadError}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void loadVerifiedCatalog()}
              className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
            >
              <RefreshCw className="h-4 w-4" />
              إعادة المحاولة
            </button>
          </div>
        </div>
      </div>
    );
  }

  // State 3: Empty State
  if (allServices.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-surface p-10 text-center sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle text-ink-muted">
            <PackageOpen className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-ink">
            لا توجد عروض معتمدة متاحة لفتح جمعية حالياً
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-muted">
            تُفتح الجمعيات حصراً من عروض المورّدين الموثّقين قانونياً لدى
            جِوار. يمكنك تصفح الجمعيات القائمة الآن أو التسجيل كمورّد جديد.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/#pools"
              className="pressable rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
            >
              استكشاف الجمعيات المفتوحة
            </Link>
            <Link
              href="/suppliers/register"
              className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-canvas px-5 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
            >
              <Building2 className="h-4 w-4 text-brand" />
              تسجيل مورّد للتوثيق
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // State 4 (Post-Submit Success): Celebratory New Pool Card
  if (createdPool !== null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <section
          aria-live="polite"
          className="rounded-2xl border-2 border-success/30 bg-surface p-6 sm:p-10"
        >
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-success/10 text-success">
              <PartyPopper className="h-7 w-7" />
            </span>

            <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">
              تم فتح جمعية حيك بنجاح!
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              أصبحت جمعية{" "}
              <strong className="font-semibold text-ink">
                {createdPool.city} · {createdPool.neighborhood}
              </strong>{" "}
              مفتوحة الآن أمام الجيران للانضمام وحجز حصصهم لتخفيض السعر نحو
              شريحة الجملة.
            </p>
          </div>

          <div className="mt-7 rounded-2xl border border-border bg-canvas/70 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink-muted">
              <span className="inline-flex items-center gap-1.5 font-semibold text-brand">
                <ShieldCheck className="h-4 w-4" />
                {createdPool.supplierName}
              </span>
              <span className="rounded-full bg-surface px-3 py-1 font-semibold text-ink">
                {CATEGORY_LABELS[createdPool.category]}
              </span>
            </div>

            <h2 className="mt-3 text-lg font-bold text-ink sm:text-xl">
              {createdPool.title}
            </h2>

            <dl className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-ink-muted">الحي ونقطة الاستلام</dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {createdPool.city} · {createdPool.neighborhood}
                </dd>
                <dd className="mt-0.5 text-xs text-ink-muted">
                  {createdPool.pickupPoint}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">سعر الانطلاق ← الجملة</dt>
                <dd className="tabular-nums mt-1 text-base font-bold text-ink">
                  {formatUsdFromCents(createdPool.basePriceCents)} ←{" "}
                  <span className="text-brand">
                    {formatUsdFromCents(
                      createdPool.pricing.lowestTierPriceCents
                    )}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">السقف المعتمد</dt>
                <dd className="tabular-nums mt-1 text-base font-bold text-ink">
                  {createdPool.maxUnits} {createdPool.unitLabel}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href={`/pools/${createdPool.slug}`}
              className="pressable inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-canvas hover:bg-brand-hover sm:text-base"
            >
              انتقل إلى صفحة الجمعية واحجز حصتك
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link
              href="/#pools"
              className="pressable inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3.5 text-sm font-semibold text-ink hover:border-brand/50"
            >
              العودة لاستكشاف جمعيات الأحياء
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const sortedTiers =
    selectedService !== undefined
      ? [...selectedService.tiers].sort((a, b) => a.minUnits - b.minUnits)
      : [];
  const lowestPriceCents =
    selectedService !== undefined
      ? getLowestTierPriceCents(selectedService)
      : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl space-y-2.5">
          <h1 className="text-3xl font-bold leading-[1.2] text-ink sm:text-4xl">
            افتح جمعية جديدة لحيك
          </h1>
          <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
            اختر عرضاً من كتالوج المورّدين الموثّقين قانونياً وحدد موقع حيك
            ونقطة الاستلام. يفحص النظام تلقائياً وجود جمعية مفتوحة في نفس الحي
            قبل الإنشاء.
          </p>
        </div>

        <Link
          href="/suppliers"
          className="pressable inline-flex items-center gap-1.5 self-start rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-brand hover:border-brand/50"
        >
          <ShieldCheck className="h-4 w-4" />
          مقارنة كل عروض المورّدين
        </Link>
      </div>

      {/* Main Split Grid: Form + Read-Only Verified Offer Ledger */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Creation Form */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="space-y-6 rounded-2xl border border-border bg-surface p-5 sm:p-7"
        >
          {/* 1. Verified Service Selection */}
          <div className="space-y-2">
            <label
              htmlFor="pool-service-select"
              className="block text-sm font-bold text-ink"
            >
              1. اختر العرض من مورّد موثّق قانونياً
            </label>
            <select
              id="pool-service-select"
              value={selectedServiceId}
              onChange={(e) => handleServiceChange(e.target.value)}
              className="w-full rounded-xl border border-border bg-canvas px-3.5 py-3 text-sm font-medium text-ink focus:border-brand"
            >
              {suppliers.map((supplier) => (
                <optgroup
                  key={supplier.id}
                  label={`${supplier.companyName} — موثّق قانونياً`}
                >
                  {supplier.services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.title} ({CATEGORY_LABELS[service.category]} ·{" "}
                      {formatUsdFromCents(getLowestTierPriceCents(service))})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {fieldErrors.serviceId !== undefined && (
              <p className="text-xs font-semibold text-danger">
                {fieldErrors.serviceId}
              </p>
            )}
          </div>

          {/* 2 & 3. City & Neighborhood */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="pool-city-select"
                className="block text-sm font-bold text-ink"
              >
                2. المدينة
              </label>
              <select
                id="pool-city-select"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setConfirmDistinctService(false);
                  setSubmitError(null);
                  setFieldErrors((prev) => ({ ...prev, city: undefined }));
                }}
                className="w-full rounded-xl border border-border bg-canvas px-3.5 py-3 text-sm font-medium text-ink focus:border-brand"
              >
                {availableCitiesForService.map((cityName) => (
                  <option key={cityName} value={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
              {selectedService !== undefined && (
                <p className="text-xs text-ink-muted">
                  المدن المغطاة لهذا المورّد:{" "}
                  {selectedService.citiesCovered.join("، ")}
                </p>
              )}
              {fieldErrors.city !== undefined && (
                <p className="text-xs font-semibold text-danger">
                  {fieldErrors.city}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="pool-neighborhood-input"
                className="block text-sm font-bold text-ink"
              >
                3. اسم الحي
              </label>
              <input
                id="pool-neighborhood-input"
                type="text"
                value={neighborhood}
                onChange={(e) => {
                  setNeighborhood(e.target.value);
                  setConfirmDistinctService(false);
                  setSubmitError(null);
                  setFieldErrors((prev) => ({
                    ...prev,
                    neighborhood: undefined,
                  }));
                }}
                placeholder="مثال: حي الشهباء، المزة، حي الإنشاءات"
                className="w-full rounded-xl border border-border bg-canvas px-3.5 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand"
              />
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                <span>
                  يوحّد النظام أسماء الأحياء تلقائياً (مثل «الشهباء» و«حي
                  الشهباء») لمنع تشتت الجيران.
                </span>
              </p>
              {fieldErrors.neighborhood !== undefined && (
                <p className="text-xs font-semibold text-danger">
                  {fieldErrors.neighborhood}
                </p>
              )}
            </div>
          </div>

          {/* Live Same-Neighborhood Guard Status */}
          {neighborhood.trim().length >= 2 && (
            <div className="space-y-3">
              {isCheckingDuplicate && (
                <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle/60 px-4 py-3 text-xs font-semibold text-ink-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-brand" />
                  <span>
                    جاري التحقق من وجود جمعية نشطة في «{city} ·{" "}
                    {neighborhood.trim()}»...
                  </span>
                </div>
              )}

              {!isCheckingDuplicate && duplicateCheckError !== null && (
                <div className="rounded-xl border border-danger/30 bg-surface px-4 py-3 text-xs font-semibold text-danger">
                  {duplicateCheckError}
                </div>
              )}

              {!isCheckingDuplicate &&
                duplicateResult !== null &&
                duplicateResult.hasActivePool &&
                duplicateResult.existingPool !== null &&
                duplicateResult.matchKind !== "NONE" && (
                  <SameNeighborhoodAlertCard
                    existingPool={duplicateResult.existingPool}
                    matchKind={duplicateResult.matchKind}
                    confirmDistinctService={confirmDistinctService}
                    onConfirmDistinctChange={(checked) => {
                      setConfirmDistinctService(checked);
                      setSubmitError(null);
                    }}
                  />
                )}

              {!isCheckingDuplicate &&
                duplicateCheckError === null &&
                duplicateResult !== null &&
                !duplicateResult.hasActivePool && (
                  <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-surface-subtle/50 px-4 py-3 text-xs font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      لا توجد جمعية مفتوحة حالياً لهذا العرض في «{city} ·{" "}
                      {neighborhood.trim()}» — يمكنك فتح الجمعية الأولى لحيك!
                    </span>
                  </div>
                )}
            </div>
          )}

          {/* 4. Proposed Pickup Point */}
          <div className="space-y-2">
            <label
              htmlFor="pool-pickup-point"
              className="block text-sm font-bold text-ink"
            >
              4. نقطة الاستلام المقترحة في الحي
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute start-3.5 top-3.5 h-4 w-4 text-accent" />
              <input
                id="pool-pickup-point"
                type="text"
                value={pickupPoint}
                onChange={(e) => {
                  setPickupPoint(e.target.value);
                  setSubmitError(null);
                  setFieldErrors((prev) => ({
                    ...prev,
                    pickupPoint: undefined,
                  }));
                }}
                placeholder="مثال: ساحة جامع الرحمن — مدخل الحارة الشرقي"
                className="w-full rounded-xl border border-border bg-canvas py-3 ps-10 pe-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand"
              />
            </div>
            <p className="text-xs text-ink-muted">
              يُسلّم المورّد الطلبية الموحّدة في هذه النقطة ويسلّم كل جار حصته
              عبر كود الاستلام الخاص <code className="font-mono">JW-XXXX</code>.
            </p>
            {fieldErrors.pickupPoint !== undefined && (
              <p className="text-xs font-semibold text-danger">
                {fieldErrors.pickupPoint}
              </p>
            )}
          </div>

          {submitError !== null && (
            <div
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm font-semibold text-danger"
            >
              {submitError}
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={
                isSubmitting ||
                isCheckingDuplicate ||
                isBlockedByExactDuplicate ||
                needsCategoryConfirmation
              }
              className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-canvas hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-55 sm:text-base"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري إنشاء جمعية الحي...
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4" />
                  افتح جمعية الحي الآن
                </>
              )}
            </button>
          </div>
        </form>

        {/* Read-Only Verified Offer & Pricing Tiers Panel */}
        {selectedService !== undefined && (
          <aside
            aria-label="تفاصيل العرض والشرائح المعتمدة للقراءة فقط"
            className="overflow-hidden rounded-2xl border border-border bg-surface"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
              <Image
                src={selectedService.imageUrl}
                alt={selectedService.title}
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
              <div className="absolute top-3 start-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-surface/95 px-3 py-1 text-xs font-semibold text-ink">
                  {CATEGORY_LABELS[selectedService.category]}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-gold-soft px-3 py-1 text-xs font-bold text-gold">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                  عرض مورّد موثّق
                </span>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-bold leading-snug text-ink">
                  {selectedService.title}
                </h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{selectedService.supplierName}</span>
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {selectedService.description}
                </p>
              </div>

              {/* Read-only lock notice */}
              <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle/60 px-3.5 py-2.5 text-xs font-medium text-ink-muted">
                <Lock className="h-4 w-4 shrink-0 text-brand" />
                <span>
                  الأسعار وسقف الوحدات مثبتة تلقائياً من عقد المورّد المعتمد
                  ولا يمكن تعديلها يدوياً.
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-xl border border-border bg-canvas p-3.5 text-center">
                <div>
                  <span className="block text-[11px] text-ink-muted">
                    سعر المفرّق
                  </span>
                  <span className="tabular-nums mt-0.5 block text-sm font-semibold text-ink-muted line-through">
                    {formatUsdFromCents(selectedService.basePriceCents)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-ink-muted">
                    أقل شريحة جملة
                  </span>
                  <span className="tabular-nums mt-0.5 block text-base font-bold text-brand">
                    {formatUsdFromCents(lowestPriceCents)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-ink-muted">
                    الحد الأقصى للحملة
                  </span>
                  <span className="tabular-nums mt-0.5 block text-base font-bold text-ink">
                    {selectedService.maxUnits} {selectedService.unitLabel}
                  </span>
                </div>
              </div>

              {/* Read-Only Tiers Table */}
              {sortedTiers.length > 0 && (
                <div className="space-y-2">
                  <span className="block text-xs font-bold text-ink">
                    شرائح التسعير التلقائي عند انضمام الجيران
                  </span>
                  <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                    {sortedTiers.map((tier, index) => {
                      const isLowest = index === sortedTiers.length - 1;
                      return (
                        <div
                          key={tier.id}
                          className={`flex items-center justify-between px-4 py-2.5 text-sm ${
                            isLowest ? "bg-surface-subtle/70" : "bg-surface"
                          }`}
                        >
                          <span className="tabular-nums font-medium text-ink">
                            ابتداءً من {tier.minUnits} {selectedService.unitLabel}
                          </span>
                          <span
                            className={`tabular-nums font-bold ${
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
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
