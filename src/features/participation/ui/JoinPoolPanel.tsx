"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Minus,
  Plus,
  Sparkles,
  TrendingDown,
  UserCheck,
} from "lucide-react";
import { NeighborOnlyNotice } from "@/components/ui";
import { calculatePoolPricing, formatUsdFromCents } from "@/lib/pricing";
import { STATUS_LABELS, type PoolDetailViewContract } from "@/features/pools/schemas";
import {
  JoinPoolInputSchema,
  type JoinPoolResult,
} from "@/features/participation/schemas";
import { submitJoinPool } from "@/features/participation/ui/participation-client";

interface JoinPoolPanelProps {
  pool: PoolDetailViewContract;
  isAuthenticated?: boolean;
  viewerRole?: "USER" | "SUPPLIER" | "ADMIN" | null;
  defaultNeighborName?: string;
  defaultPhone?: string;
  onPreviewUnitsChange: (previewUnits: number) => void;
  onOptimisticJoinStart: (units: number) => void;
  onOptimisticJoinRollback: () => void;
  onJoinSuccess: (result: JoinPoolResult) => void;
}

interface FieldErrors {
  neighborName?: string;
  phone?: string;
  units?: string;
}

export function JoinPoolPanel({
  pool,
  isAuthenticated = false,
  viewerRole = null,
  defaultNeighborName = "",
  defaultPhone = "",
  onPreviewUnitsChange,
  onOptimisticJoinStart,
  onOptimisticJoinRollback,
  onJoinSuccess,
}: JoinPoolPanelProps) {
  const remainingUnits = Math.max(0, pool.maxUnits - pool.claimedUnits);
  const maxSelectableUnits = Math.min(20, remainingUnits);
  const isJoinable = pool.status === "OPEN" && remainingUnits > 0;
  const isNeighborViewer = viewerRole === null || viewerRole === "USER";

  const [neighborName, setNeighborName] = useState<string>(defaultNeighborName);
  const [phone, setPhone] = useState<string>(defaultPhone);
  const [units, setUnits] = useState<number>(1);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const clampedUnits =
    maxSelectableUnits > 0
      ? Math.max(1, Math.min(maxSelectableUnits, units))
      : 0;

  useEffect(() => {
    if (!isJoinable || !isAuthenticated || !isNeighborViewer) {
      onPreviewUnitsChange(0);
      return;
    }
    onPreviewUnitsChange(clampedUnits);
  }, [isJoinable, isAuthenticated, isNeighborViewer, clampedUnits, onPreviewUnitsChange]);

  if (isJoinable && isAuthenticated && !isNeighborViewer) {
    return (
      <NeighborOnlyNotice
        title="الانضمام متاح لحسابات الجيران فقط"
        body="حسابات الموردين والإدارة لا يمكنها الانضمام إلى جمعيات الأحياء. للانضمام سجّل الدخول بحساب جار."
        homeHref={viewerRole === "ADMIN" ? "/admin" : "/supplier"}
        homeLabel="العودة إلى لوحتي"
      />
    );
  }

  if (isJoinable && !isAuthenticated) {
    const returnUrl = encodeURIComponent(`/pools/${pool.slug}`);
    return (
      <section
        aria-label="يلزم تسجيل الدخول للانضمام للجمعية"
        className="rounded-2xl border border-border bg-surface p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <UserCheck className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-ink">
              أنشئ حساباً أو سجّل دخولك للانضمام
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              لضمان جدية الحجوزات وتتبّع حالة توصيل الجمعية بعد اكتمال العدد، يلزم
              تسجيل الدخول بحساب جِوار (عبر البريد الإلكتروني أو Google) قبل حجز
              حصتك.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-surface-subtle/70 p-3.5 text-xs text-ink-muted">
          <div className="flex items-center justify-between gap-2">
            <span>السعر الحالي للحصة</span>
            <span className="tabular-nums text-sm font-bold text-brand">
              {formatUsdFromCents(pool.pricing.activePriceCents)}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span>الحصص المتبقية</span>
            <span className="tabular-nums font-semibold text-ink">
              {remainingUnits} من {pool.maxUnits} {pool.unitLabel}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <Link
            href={`/login?mode=register&redirect=${returnUrl}`}
            className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover"
          >
            إنشاء حساب جديد للانضمام
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link
            href={`/login?redirect=${returnUrl}`}
            className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
          >
            لديّ حساب بالفعل — تسجيل الدخول
          </Link>
        </div>
      </section>
    );
  }

  if (!isJoinable) {
    return (
      <section
        aria-label="حالة الانضمام للجمعية"
        className="rounded-2xl border border-border bg-surface p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-brand">
            {pool.status === "DELIVERED" ? (
              <CheckCircle2 className="h-5 w-5 text-success" />
            ) : (
              <Lock className="h-5 w-5 text-gold" />
            )}
          </span>
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-ink">
                {pool.status === "EXPIRED"
                  ? "انتهت مهلة هذه الجمعية دون اكتمال العدد"
                  : remainingUnits === 0
                    ? "اكتمل عدد الحصص في هذه الجمعية"
                    : "أُغلق باب الانضمام لهذه الحملة"}
              </h2>
              <span className="inline-flex items-center rounded-full border border-gold/50 bg-gold-soft px-2.5 py-0.5 text-xs font-bold text-ink">
                {STATUS_LABELS[pool.status]}
              </span>
            </div>
            {pool.status === "EXPIRED" ? (
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                لم يكتمل عدد الحصص قبل انتهاء المهلة فأُغلقت الجمعية دون شحن. يمكنك فتح جمعية جديدة أو الانضمام إلى جمعية أخرى مفتوحة في حيّك.
              </p>
            ) : (
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              تم حجز{" "}
              <span className="tabular-nums font-bold text-ink">
                {pool.claimedUnits} / {pool.maxUnits}
              </span>{" "}
              حصص وتثبيت السعر النهائي عند{" "}
              <span className="tabular-nums font-bold text-brand">
                {formatUsdFromCents(pool.pricing.activePriceCents)}
              </span>
              . إذا كان لديك حجز مسبق يمكنك تتبعه مباشرة بكود الاستلام.
            </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5 border-t border-border pt-4">
          <Link
            href="/track"
            className="pressable inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
          >
            تتبّع حجزك بكود JW-XXXXXXXX
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link
            href="/create"
            className="pressable inline-flex items-center justify-center rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
          >
            افتح جمعية جديدة
          </Link>
        </div>
      </section>
    );
  }

  const currentPricing = calculatePoolPricing(
    pool.basePriceCents,
    pool.tiers,
    pool.claimedUnits
  );
  const projectedClaimed = Math.min(
    pool.maxUnits,
    pool.claimedUnits + clampedUnits
  );
  const projectedPricing = calculatePoolPricing(
    pool.basePriceCents,
    pool.tiers,
    projectedClaimed
  );

  const unlocksLowerTier =
    projectedPricing.activePriceCents < currentPricing.activePriceCents;
  const userTotalCents = clampedUnits * projectedPricing.activePriceCents;
  const userPersonalSavedCents =
    clampedUnits *
    Math.max(0, pool.basePriceCents - projectedPricing.activePriceCents);
  const unitWord = clampedUnits === 1 ? "حصة" : "حصص";

  function updateUnits(next: number) {
    const bounded = Math.max(1, Math.min(maxSelectableUnits, next));
    setUnits(bounded);
    setFieldErrors((prev) => ({ ...prev, units: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setSubmitError(null);
    const parsed = JoinPoolInputSchema.safeParse({
      neighborName,
      phone,
      units: clampedUnits,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "neighborName" && nextErrors.neighborName === undefined) {
          nextErrors.neighborName = issue.message;
        } else if (key === "phone" && nextErrors.phone === undefined) {
          nextErrors.phone = issue.message;
        } else if (key === "units" && nextErrors.units === undefined) {
          nextErrors.units = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    onOptimisticJoinStart(parsed.data.units);

    try {
      const result = await submitJoinPool(pool.slug, parsed.data);
      onJoinSuccess(result);
    } catch (err) {
      onOptimisticJoinRollback();
      const message =
        err instanceof Error && err.message.length > 0
          ? err.message
          : "تعذّر تأكيد الانضمام حالياً، يرجى المحاولة مرة أخرى.";
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-label="نموذج الانضمام للجمعية"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="border-b border-border pb-4">
        <h2 className="text-lg font-bold text-ink sm:text-xl">
          انضم لحملة الحي واحصل على كود استلامك
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
          احجز حصتك الآن دون دفع مسبق — يتم الدفع عند الاستلام المباشر من
          المورّد في نقطة الحي.
        </p>
      </div>

      {/* Live Impact Savings Simulator */}
      <div
        className={`mt-4 rounded-xl border p-4 transition-colors duration-200 ${
          unlocksLowerTier
            ? "border-accent/40 bg-accent-soft"
            : "border-brand/25 bg-surface-subtle/85"
        }`}
      >
        <div className="flex items-start gap-2.5">
          <span
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
              unlocksLowerTier
                ? "bg-accent text-surface"
                : "bg-brand text-canvas"
            }`}
          >
            {unlocksLowerTier ? (
              <TrendingDown className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </span>
          <div className="space-y-1.5 text-xs leading-relaxed sm:text-sm">
            {unlocksLowerTier ? (
              <p className="tabular-nums font-bold text-ink">
                بانضمامك الآن بـ {clampedUnits} {unitWord} سينخفض السعر للجميع
                إلى{" "}
                <span className="text-accent">
                  {formatUsdFromCents(projectedPricing.activePriceCents)}
                </span>{" "}
                ويوفر الحي إجمالاً{" "}
                <span className="text-brand">
                  {formatUsdFromCents(
                    projectedPricing.totalNeighborhoodSavedCents
                  )}
                </span>
                !
              </p>
            ) : projectedPricing.nextTier !== null ? (
              <p className="tabular-nums font-semibold text-ink">
                بانضمامك الآن بـ {clampedUnits} {unitWord} تستقر الشريحة الحالية
                عند{" "}
                <span className="font-bold text-brand">
                  {formatUsdFromCents(projectedPricing.activePriceCents)}
                </span>{" "}
                ويوفر الحي إجمالاً{" "}
                <span className="font-bold text-brand">
                  {formatUsdFromCents(
                    projectedPricing.totalNeighborhoodSavedCents
                  )}
                </span>
                ، ويتبقى{" "}
                <span className="font-bold text-accent">
                  {projectedPricing.nextTier.unitsRemaining}
                </span>{" "}
                حصص فقط لهبوط السعر للجميع إلى{" "}
                <span className="font-bold text-accent">
                  {formatUsdFromCents(projectedPricing.nextTier.priceCents)}
                </span>
                .
              </p>
            ) : (
              <p className="tabular-nums font-semibold text-ink">
                الشريحة القصوى مفعّلة! بانضمامك الآن بـ {clampedUnits} {unitWord}{" "}
                تحجز بأقل سعر جملة{" "}
                <span className="font-bold text-success">
                  {formatUsdFromCents(projectedPricing.activePriceCents)}
                </span>{" "}
                ويوفر الحي إجمالاً{" "}
                <span className="font-bold text-brand">
                  {formatUsdFromCents(
                    projectedPricing.totalNeighborhoodSavedCents
                  )}
                </span>
                .
              </p>
            )}

            <div className="tabular-nums flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-ink-muted">
              <span>
                إجمالي حصتك:{" "}
                <strong className="text-ink">
                  {formatUsdFromCents(userTotalCents)}
                </strong>
              </span>
              {userPersonalSavedCents > 0 && (
                <span>
                  توفيرك الشخصي:{" "}
                  <strong className="text-success">
                    {formatUsdFromCents(userPersonalSavedCents)}
                  </strong>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Join Form */}
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {/* Units Stepper */}
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="join-units-display"
              className="text-xs font-semibold text-ink sm:text-sm"
            >
              عدد الحصص ({pool.unitLabel})
            </label>
            <span className="tabular-nums text-xs font-medium text-ink-muted">
              المتبقي في الجمعية: {remainingUnits}
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between rounded-xl border border-border bg-canvas px-3 py-2">
            <button
              type="button"
              onClick={() => updateUnits(clampedUnits - 1)}
              disabled={isSubmitting || clampedUnits <= 1}
              aria-label="إنقاص عدد الحصص"
              className="pressable flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-ink hover:border-brand/50 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>

            <div id="join-units-display" className="text-center">
              <span className="tabular-nums text-xl font-bold text-ink">
                {clampedUnits}
              </span>
              <span className="ms-1.5 text-xs font-medium text-ink-muted">
                {unitWord}
              </span>
            </div>

            <button
              type="button"
              onClick={() => updateUnits(clampedUnits + 1)}
              disabled={isSubmitting || clampedUnits >= maxSelectableUnits}
              aria-label="زيادة عدد الحصص"
              className="pressable flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-ink hover:border-brand/50 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {fieldErrors.units !== undefined && (
            <p className="mt-1.5 text-xs font-medium text-danger">
              {fieldErrors.units}
            </p>
          )}
        </div>

        {/* Full Name */}
        <div>
          <label
            htmlFor="join-neighbor-name"
            className="block text-xs font-semibold text-ink sm:text-sm"
          >
            الاسم الكامل للجار
          </label>
          <input
            id="join-neighbor-name"
            name="neighborName"
            type="text"
            autoComplete="name"
            value={neighborName}
            onChange={(e) => {
              setNeighborName(e.target.value);
              if (fieldErrors.neighborName !== undefined) {
                setFieldErrors((prev) => ({
                  ...prev,
                  neighborName: undefined,
                }));
              }
            }}
            disabled={isSubmitting}
            placeholder="مثال: سامر محمد الحلبي"
            className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 disabled:opacity-60"
          />
          {fieldErrors.neighborName !== undefined ? (
            <p className="mt-1 text-xs font-medium text-danger">
              {fieldErrors.neighborName}
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-ink-muted">
              يظهر في سجل الجيران بالاسم المختصر فقط (مثال: سامر م.) حفاظاً على
              خصوصيتك.
            </p>
          )}
        </div>

        {/* Syrian Mobile Number */}
        <div>
          <label
            htmlFor="join-phone"
            className="block text-xs font-semibold text-ink sm:text-sm"
          >
            رقم الموبايل السوري (للتأكيد عند نقطة التسليم)
          </label>
          <input
            id="join-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            dir="ltr"
            autoComplete="tel"
            maxLength={10}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (fieldErrors.phone !== undefined) {
                setFieldErrors((prev) => ({ ...prev, phone: undefined }));
              }
            }}
            disabled={isSubmitting}
            placeholder="0944123456"
            className="font-mono tabular-nums mt-1.5 w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-start text-sm text-ink placeholder:text-ink-muted/70 disabled:opacity-60"
          />
          {fieldErrors.phone !== undefined ? (
            <p className="mt-1 text-xs font-medium text-danger">
              {fieldErrors.phone}
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-ink-muted">
              لن يُعرض رقمك لأي جار آخر؛ يُحفظ محجوباً لإثبات هويتك عند الاستلام.
            </p>
          )}
        </div>

        {submitError !== null && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-3.5 py-3 text-xs font-medium text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="pressable flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>جارٍ تثبيت الحجز وإصدار كود الاستلام...</span>
            </>
          ) : (
            <>
              <UserCheck className="h-4 w-4" />
              <span className="tabular-nums">
                تأكيد الانضمام ({clampedUnits} {unitWord}) وإصدار التذكرة
              </span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}
