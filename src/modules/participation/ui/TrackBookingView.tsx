"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  TicketCheck,
  TrendingDown,
  User,
  Users,
  X,
} from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import {
  CATEGORY_LABELS,
  PickupCodeQuerySchema,
  STATUS_LABELS,
  fetchTrackingByPickupCode,
  type TrackBookingViewContract,
} from "@/modules/pools/ui/public-api";
import {
  PoolStatusTimeline,
  formatArabicTimestamp,
} from "@/modules/participation/ui/PoolStatusTimeline";

interface QuickSampleCode {
  code: string;
  label: string;
}

const QUICK_SAMPLE_CODES: readonly QuickSampleCode[] = [
  {
    code: "JW-4829",
    label: "حلب · الشهباء (بطارية شمسية)",
  },
  {
    code: "JW-7310",
    label: "دمشق · المزة (مازوت تدفئة)",
  },
];

export function TrackBookingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="جاري البحث عن بيانات كود الاستلام"
      className="space-y-6"
    >
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Stamped Receipt Skeleton */}
        <div className="animate-pulse rounded-2xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between gap-4 border-b border-dashed border-border pb-5">
            <div className="space-y-2.5">
              <div className="h-4 w-36 rounded bg-surface-subtle" />
              <div className="h-9 w-44 rounded-lg bg-surface-subtle" />
            </div>
            <div className="h-9 w-28 rounded-xl bg-surface-subtle" />
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="h-16 rounded-xl bg-surface-subtle" />
            <div className="h-16 rounded-xl bg-surface-subtle" />
            <div className="h-16 rounded-xl bg-surface-subtle" />
            <div className="h-16 rounded-xl bg-surface-subtle" />
          </div>
        </div>

        {/* Pricing & Location Skeleton */}
        <div className="space-y-6">
          <div className="animate-pulse rounded-2xl border border-border bg-surface p-6">
            <div className="h-5 w-44 rounded bg-surface-subtle" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="h-20 rounded-xl bg-surface-subtle" />
              <div className="h-20 rounded-xl bg-surface-subtle" />
            </div>
            <div className="mt-4 h-14 rounded-xl bg-surface-subtle" />
          </div>
          <div className="animate-pulse rounded-2xl border border-border bg-surface p-6">
            <div className="h-5 w-40 rounded bg-surface-subtle" />
            <div className="mt-3 h-4 w-full rounded bg-surface-subtle" />
            <div className="mt-2 h-4 w-2/3 rounded bg-surface-subtle" />
          </div>
        </div>
      </div>

      {/* Timeline Skeleton */}
      <div className="animate-pulse rounded-2xl border border-border bg-surface p-6">
        <div className="h-6 w-52 rounded bg-surface-subtle" />
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <div className="h-28 rounded-xl bg-surface-subtle" />
          <div className="h-28 rounded-xl bg-surface-subtle" />
          <div className="h-28 rounded-xl bg-surface-subtle" />
          <div className="h-28 rounded-xl bg-surface-subtle" />
        </div>
      </div>
    </div>
  );
}

export function TrackBookingView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlCodeParam = searchParams.get("code") ?? "";

  const [inputCode, setInputCode] = useState<string>(
    urlCodeParam.trim().toUpperCase()
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [activeCode, setActiveCode] = useState<string | null>(null);
  const [tracking, setTracking] = useState<TrackBookingViewContract | null>(
    null
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const trimmedParam = urlCodeParam.trim();
    if (trimmedParam.length === 0) {
      setActiveCode(null);
      setTracking(null);
      setErrorMessage(null);
      setValidationError(null);
      setIsLoading(false);
      return;
    }

    const parsed = PickupCodeQuerySchema.safeParse({ code: trimmedParam });
    if (!parsed.success) {
      setInputCode(trimmedParam.toUpperCase());
      setValidationError(
        parsed.error.issues[0]?.message ??
          "يرجى إدخال كود استلام صحيح بصيغة JW-XXXX (مثال: JW-4829)"
      );
      setActiveCode(null);
      setTracking(null);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    const normalizedCode = parsed.data.code;
    setInputCode(normalizedCode);
    setValidationError(null);
    setActiveCode(normalizedCode);
    setErrorMessage(null);
    setIsLoading(true);

    let cancelled = false;

    fetchTrackingByPickupCode(normalizedCode)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setTracking(result);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        const message =
          err instanceof Error && err.message.length > 0
            ? err.message
            : "تعذّر الاتصال بالخادم أثناء البحث عن كود الاستلام";
        setErrorMessage(message);
        setTracking(null);
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [urlCodeParam, reloadNonce]);

  function navigateToCode(validCode: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("code", validCode);
    const currentNormalized = urlCodeParam.trim().toUpperCase();
    if (currentNormalized === validCode) {
      setReloadNonce((prev) => prev + 1);
    } else {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = PickupCodeQuerySchema.safeParse({ code: inputCode });
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ??
          "يرجى إدخال كود استلام صحيح بصيغة JW-XXXX (مثال: JW-4829)"
      );
      return;
    }
    setValidationError(null);
    setInputCode(parsed.data.code);
    navigateToCode(parsed.data.code);
  }

  function handleQuickSample(sampleCode: string) {
    const parsed = PickupCodeQuerySchema.safeParse({ code: sampleCode });
    if (!parsed.success) {
      return;
    }
    setValidationError(null);
    setInputCode(parsed.data.code);
    navigateToCode(parsed.data.code);
  }

  function handleClearSearch() {
    setInputCode("");
    setValidationError(null);
    setErrorMessage(null);
    setTracking(null);
    setActiveCode(null);
    if (urlCodeParam.trim().length > 0) {
      router.push(pathname, { scroll: false });
    }
  }

  function handleRetry() {
    setErrorMessage(null);
    setReloadNonce((prev) => prev + 1);
  }

  async function handleCopyPickupCode(code: string) {
    if (typeof navigator === "undefined" || navigator.clipboard === undefined) {
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedCode(false);
      }, 2200);
    } catch {
      // Clipboard write unavailable or denied
    }
  }

  const showQuickSamples = inputCode.trim().length === 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Page Header & Search Ledger */}
      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold leading-[1.2] text-ink sm:text-4xl">
            تتبع حجزك وكود الاستلام
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
            أدخل كود الاستلام الخاص بك (بصيغة{" "}
            <span dir="ltr" className="font-mono font-semibold text-ink">
              JW-XXXX
            </span>
            ) لمراجعة إيصال الحصة، السعر النهائي بعد خصم الحي، وموقع التسليم.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-stretch"
        >
          <div className="relative flex-1">
            <label htmlFor="pickup-code-input" className="sr-only">
              كود الاستلام
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 start-4 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              id="pickup-code-input"
              name="code"
              type="text"
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              maxLength={10}
              value={inputCode}
              onChange={(event) => {
                const upper = event.target.value.toUpperCase();
                setInputCode(upper);
                if (validationError !== null) {
                  setValidationError(null);
                }
              }}
              placeholder="JW-4829"
              aria-invalid={validationError !== null}
              aria-describedby={
                validationError !== null ? "pickup-code-error" : undefined
              }
              className={`tabular-nums h-12 w-full rounded-xl border bg-canvas ps-11 pe-11 font-mono text-base font-semibold tracking-wider text-ink placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-muted/65 focus:outline-none ${
                validationError !== null
                  ? "border-danger bg-surface focus:border-danger"
                  : "border-border focus:border-brand"
              }`}
            />
            {inputCode.length > 0 && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="مسح الكود والعودة للبحث"
                className="pressable absolute top-1/2 end-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="pressable inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-70 sm:text-base"
          >
            <TicketCheck className="h-4 w-4" />
            {isLoading ? "جاري التحقق..." : "تتبع الحجز الآن"}
          </button>
        </form>

        {validationError !== null && (
          <p
            id="pickup-code-error"
            role="alert"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-danger"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{validationError}</span>
          </p>
        )}

        {/* Quick-Try Sample Codes when input is empty */}
        {showQuickSamples && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/80 pt-4">
            <span className="text-xs font-medium text-ink-muted">
              تجربة سريعة بنقرة واحدة:
            </span>
            {QUICK_SAMPLE_CODES.map((sample) => (
              <button
                key={sample.code}
                type="button"
                onClick={() => handleQuickSample(sample.code)}
                className="pressable inline-flex items-center gap-2 rounded-full border border-border bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-ink hover:border-brand/50 hover:bg-canvas"
              >
                <span
                  dir="ltr"
                  className="tabular-nums font-mono font-bold text-brand"
                >
                  {sample.code}
                </span>
                <span className="text-ink-muted">{sample.label}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Main Content Area: 4 Mandatory States */}
      <div className="mt-7">
        {/* 1. Loading Skeleton */}
        {isLoading && <TrackBookingSkeleton />}

        {/* 2. Error + Retry */}
        {!isLoading && errorMessage !== null && (
          <section
            role="alert"
            className="rounded-2xl border border-danger/35 bg-surface p-6 sm:p-8"
          >
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    تعذّر جلب بيانات كود الاستلام
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {errorMessage}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRetry}
                className="pressable inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
              >
                <RotateCcw className="h-4 w-4" />
                إعادة المحاولة
              </button>
            </div>
          </section>
        )}

        {/* 3a. Empty State: Valid code searched but not found */}
        {!isLoading &&
          errorMessage === null &&
          activeCode !== null &&
          tracking === null && (
            <section className="rounded-2xl border border-border bg-surface p-7 text-center sm:p-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-ink-muted">
                <Search className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-ink">
                لم نجد حجزاً مطابقاً للكود{" "}
                <span
                  dir="ltr"
                  className="tabular-nums font-mono text-accent"
                >
                  {activeCode}
                </span>
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-muted">
                تأكّد من كتابة الكود بصيغة{" "}
                <span dir="ltr" className="font-mono font-semibold text-ink">
                  JW-XXXX
                </span>{" "}
                كما ظهر لك في بطاقة الاستلام عند الانضمام لجمعية الحي، أو تصفّح
                الجمعيات المفتوحة للانضمام الآن.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/40"
                >
                  <RotateCcw className="h-4 w-4" />
                  تجربة كود آخر
                </button>
                <Link
                  href="/#pools"
                  className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
                >
                  استعراض جمعيات الأحياء
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>
            </section>
          )}

        {/* 3b. Empty / Initial State: No code entered yet */}
        {!isLoading &&
          errorMessage === null &&
          activeCode === null &&
          tracking === null && (
            <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-3.5 max-w-xl">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-brand">
                    <TicketCheck className="h-5 w-5" />
                  </span>
                  <div className="space-y-1.5">
                    <h2 className="text-xl font-bold text-ink">
                      كيف تتابع حصتك في جمعية الحي؟
                    </h2>
                    <p className="text-sm leading-relaxed text-ink-muted">
                      عند انضمامك لأي حملة في حيك، تحصل على كود استلام خاص{" "}
                      <span dir="ltr" className="font-mono font-semibold text-ink">
                        JW-XXXX
                      </span>
                      . أدخل الكود أعلاه لمتابعة نزول السعر مع انضمام الجيران
                      وموعد وصول الشحنة لنقطة الحي.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row md:flex-col">
                  <Link
                    href="/#pools"
                    className="pressable inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover"
                  >
                    استكشف الجمعيات النشطة
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/create"
                    className="pressable inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle px-5 py-2.5 text-sm font-semibold text-ink hover:border-brand/40"
                  >
                    افتح جمعية جديدة لحيك
                  </Link>
                </div>
              </div>
            </section>
          )}

        {/* 4. Success State */}
        {!isLoading && errorMessage === null && tracking !== null && (
          <SuccessTrackingContent
            tracking={tracking}
            copiedCode={copiedCode}
            onCopyCode={handleCopyPickupCode}
          />
        )}
      </div>
    </div>
  );
}

interface SuccessTrackingContentProps {
  tracking: TrackBookingViewContract;
  copiedCode: boolean;
  onCopyCode: (code: string) => void;
}

function SuccessTrackingContent({
  tracking,
  copiedCode,
  onCopyCode,
}: SuccessTrackingContentProps) {
  const activeUnitPrice = tracking.pricing.activePriceCents;
  const baseUnitPrice = tracking.pricing.basePriceCents;
  const totalDueCents = activeUnitPrice * tracking.units;
  const savedPerUnitCents = Math.max(0, baseUnitPrice - activeUnitPrice);
  const totalUserSavedCents = savedPerUnitCents * tracking.units;
  const totalNeighborhoodSavedCents =
    tracking.pricing.totalNeighborhoodSavedCents;
  const isFinalLockedPrice = tracking.status !== "OPEN";

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.12fr_0.88fr]">
        {/* Perforated Stamped Pickup Receipt Card */}
        <article
          aria-label="بطاقة إيصال استلام الحصة"
          className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_10px_28px_-12px_rgba(22,36,30,0.12)]"
        >
          {/* Top Receipt Header & Code Stamp */}
          <div className="bg-gradient-to-b from-surface-subtle/65 to-surface p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    إيصال حصة مختوم
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                      tracking.isPickedUp
                        ? "border-success bg-success text-surface"
                        : "border-gold/50 bg-gold-soft text-ink"
                    }`}
                  >
                    {tracking.isPickedUp ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        تم استلام الحصة
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5 text-gold" />
                        بانتظار الاستلام عند نقطة الحي
                      </>
                    )}
                  </span>
                </div>

                <h2 className="mt-4 text-sm font-medium text-ink-muted">
                  كود الاستلام المعتمد
                </h2>
                <p
                  dir="ltr"
                  className="tabular-nums mt-1 inline-block font-mono text-3xl font-bold tracking-widest text-ink sm:text-4xl"
                >
                  {tracking.pickupCode}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onCopyCode(tracking.pickupCode)}
                className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
              >
                {copiedCode ? (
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
          </div>

          {/* Perforated Tear Line with Side Notches */}
          <div className="relative flex items-center">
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

          {/* Receipt Holder Details */}
          <div className="p-6 sm:p-7">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface-subtle/45 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <User className="h-3.5 w-3.5 text-brand" />
                  اسم الجار الحاجز
                </dt>
                <dd className="mt-1.5 text-base font-bold text-ink">
                  {tracking.neighborName}
                </dd>
              </div>

              <div className="rounded-xl border border-border bg-surface-subtle/45 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Phone className="h-3.5 w-3.5 text-brand" />
                  رقم الهاتف المحجوب للخصوصية
                </dt>
                <dd
                  dir="ltr"
                  className="tabular-nums mt-1.5 inline-block font-mono text-base font-bold text-ink"
                >
                  {tracking.maskedPhone}
                </dd>
              </div>

              <div className="rounded-xl border border-border bg-surface-subtle/45 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Package className="h-3.5 w-3.5 text-brand" />
                  عدد الحصص المحجوزة
                </dt>
                <dd className="tabular-nums mt-1.5 text-base font-bold text-ink">
                  {tracking.units} × {tracking.unitLabel}
                </dd>
              </div>

              <div className="rounded-xl border border-border bg-surface-subtle/45 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Clock className="h-3.5 w-3.5 text-brand" />
                  {tracking.isPickedUp && tracking.pickedUpAt !== null
                    ? "تاريخ تأكيد الاستلام"
                    : "تاريخ تثبيت الحجز"}
                </dt>
                <dd className="tabular-nums mt-1.5 text-sm font-semibold text-ink">
                  {tracking.isPickedUp && tracking.pickedUpAt !== null
                    ? formatArabicTimestamp(tracking.pickedUpAt)
                    : formatArabicTimestamp(tracking.createdAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-4 py-3 text-xs text-ink-muted">
              <span>
                {tracking.isPickedUp
                  ? "تم تسليم الحصة ومطابقة الكود بنجاح لدى نقطة الحي."
                  : "أبرز هذا الكود لمندوب نقطة الحي عند وصول الشحنة لإتمام التسليم."}
              </span>
              <span className="tabular-nums font-semibold text-ink">
                حالة الحملة: {STATUS_LABELS[tracking.status]}
              </span>
            </div>
          </div>
        </article>

        {/* Right Column: Pricing Savings + Pickup Point & Supplier */}
        <div className="space-y-6">
          {/* Pricing & Neighborhood Savings Card */}
          <section
            aria-label="ملخص السعر والتوفير"
            className="rounded-2xl border border-border bg-surface p-6"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
              <h2 className="text-lg font-bold text-ink">
                {isFinalLockedPrice
                  ? "السعر النهائي المثبّت والتوفير"
                  : "السعر الحالي والتوفير"}
              </h2>
              {tracking.pricing.discountPercent > 0 && (
                <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-accent/50 bg-accent-soft px-2.5 py-1 text-xs font-bold text-ink">
                  <TrendingDown className="h-3.5 w-3.5 text-accent" />
                  وفّر {tracking.pricing.discountPercent}%
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-surface-subtle/50 p-3.5">
                <p className="text-xs font-medium text-ink-muted">
                  {isFinalLockedPrice
                    ? "سعر الوحدة النهائي"
                    : "سعر الوحدة الحالي"}
                </p>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                  <span className="tabular-nums font-mono text-2xl font-bold text-brand">
                    {formatUsdFromCents(activeUnitPrice)}
                  </span>
                  {savedPerUnitCents > 0 && (
                    <span className="tabular-nums font-mono text-xs text-ink-muted line-through">
                      {formatUsdFromCents(baseUnitPrice)}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-brand/30 bg-brand/5 p-3.5">
                <p className="text-xs font-medium text-ink-muted">
                  الإجمالي المطلوب عند الاستلام
                </p>
                <p className="tabular-nums mt-1.5 font-mono text-2xl font-bold text-ink">
                  {formatUsdFromCents(totalDueCents)}
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-2 rounded-xl border border-border bg-canvas p-3.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">
                  مقدار خصمك عن سعر المفرّق ({tracking.units} حصة)
                </span>
                <span className="tabular-nums font-mono font-bold text-success">
                  {totalUserSavedCents > 0
                    ? `${formatUsdFromCents(totalUserSavedCents)}+`
                    : formatUsdFromCents(0)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  إجمالي ما وفّره الحي حتى الآن
                </span>
                <span className="tabular-nums font-mono font-bold text-accent">
                  {formatUsdFromCents(totalNeighborhoodSavedCents)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-brand" />
                  إجمالي الحصص المحجوزة في الحي
                </span>
                <span className="tabular-nums font-mono font-semibold text-ink">
                  {tracking.claimedUnits} / {tracking.maxUnits}
                </span>
              </div>
            </div>
          </section>

          {/* Pickup Point & Verified Supplier Card */}
          <section
            aria-label="نقطة الاستلام والمورّد الموثّق"
            className="rounded-2xl border border-border bg-surface p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-surface-subtle px-3 py-1 text-xs font-semibold text-ink">
                {CATEGORY_LABELS[tracking.category]}
              </span>
              {tracking.supplierVerified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-gold-soft px-3 py-1 text-xs font-semibold text-ink">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                  مورّد موثّق قانونياً
                </span>
              )}
            </div>

            <h2 className="mt-3 text-base font-bold leading-snug text-ink">
              {tracking.poolTitle}
            </h2>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <div>
                  <dt className="text-xs font-medium text-ink-muted">
                    نقطة الاستلام في الحي ({tracking.city} ·{" "}
                    {tracking.neighborhood})
                  </dt>
                  <dd className="mt-0.5 font-semibold text-ink">
                    {tracking.pickupPoint}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <div>
                  <dt className="text-xs font-medium text-ink-muted">
                    المورّد المعتمد
                  </dt>
                  <dd className="mt-0.5 font-semibold text-ink">
                    {tracking.supplierName}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-5 border-t border-border pt-4">
              <Link
                href={`/pools/${tracking.poolSlug}`}
                className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50 hover:bg-canvas"
              >
                <span>الانتقال إلى صفحة الجمعية</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* Pool Status Timeline */}
      <PoolStatusTimeline
        currentStatus={tracking.status}
        statusLogs={tracking.statusLogs}
      />
    </div>
  );
}
