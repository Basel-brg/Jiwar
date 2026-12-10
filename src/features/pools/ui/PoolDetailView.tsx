"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  MapPin,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { LivePriceDropRing } from "@/features/pools/ui/LivePriceDropRing";
import { JoinPoolPanel } from "@/features/participation/ui/JoinPoolPanel";
import { NeighborhoodPickupPass } from "@/features/participation/ui/NeighborhoodPickupPass";
import {
  PoolStatusTimeline,
  formatArabicTimestamp,
} from "@/features/participation/ui/PoolStatusTimeline";
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  type PoolDetailViewContract,
} from "@/features/pools/schemas";
import { fetchPoolDetailBySlug } from "@/features/pools/ui/pools-client";
import type {
  JoinPoolResult,
  PickupPassReceipt,
} from "@/features/participation/schemas";
import type { PoolStatus } from "@/types/contracts";

interface PoolViewer {
  isAuthenticated: boolean;
  role: "USER" | "SUPPLIER" | "ADMIN" | null;
  displayName: string | null;
  phone: string | null;
}

interface PoolDetailViewProps {
  slug: string;
  viewer?: PoolViewer;
}

function getStatusBadgeStyle(status: PoolStatus): string {
  switch (status) {
    case "OPEN":
      return "bg-accent-soft text-ink border-accent/50";
    case "LOCKED":
      return "bg-gold-soft text-ink border-gold/50";
    case "SHIPPING":
      return "bg-surface-subtle text-brand border-brand/30";
    case "DELIVERED":
      return "bg-success text-surface border-success";
    case "EXPIRED":
      return "bg-surface-subtle text-ink-muted border-border";
  }
}

export function PoolDetailView({ slug, viewer }: PoolDetailViewProps) {
  const [pool, setPool] = useState<PoolDetailViewContract | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [previewUnits, setPreviewUnits] = useState<number>(0);
  const [optimisticAddedUnits, setOptimisticAddedUnits] = useState<number>(0);
  const [activeReceipt, setActiveReceipt] = useState<PickupPassReceipt | null>(
    null
  );

  const loadPool = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const detail = await fetchPoolDetailBySlug(slug);
      setPool(detail);
    } catch (err) {
      const message =
        err instanceof Error && err.message.length > 0
          ? err.message
          : "تعذّر تحميل بيانات جمعية الحي حالياً.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadPool();
  }, [loadPool]);

  const handlePreviewUnitsChange = useCallback((nextUnits: number) => {
    setPreviewUnits(nextUnits);
  }, []);

  const handleOptimisticJoinStart = useCallback((addedUnits: number) => {
    setOptimisticAddedUnits(addedUnits);
    setPreviewUnits(0);
  }, []);

  const handleOptimisticJoinRollback = useCallback(() => {
    setOptimisticAddedUnits(0);
  }, []);

  const handleJoinSuccess = useCallback((result: JoinPoolResult) => {
    setOptimisticAddedUnits(0);
    setPreviewUnits(0);
    setPool(result.pool);
    setActiveReceipt(result.receipt);
  }, []);

  // State 1: Loading Skeleton
  if (isLoading) {
    return (
      <section
        aria-label="جارٍ تحميل تفاصيل الجمعية"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10"
      >
        <div className="h-5 w-44 animate-pulse rounded-lg bg-surface-subtle" />
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="aspect-[16/9] w-full animate-pulse bg-surface-subtle" />
              <div className="space-y-3 p-6">
                <div className="h-7 w-3/4 animate-pulse rounded-lg bg-surface-subtle" />
                <div className="h-4 w-full animate-pulse rounded-lg bg-surface-subtle" />
                <div className="h-4 w-2/3 animate-pulse rounded-lg bg-surface-subtle" />
              </div>
            </div>
            <div className="h-80 animate-pulse rounded-2xl border border-border bg-surface" />
          </div>
          <div className="space-y-6">
            <div className="h-[460px] animate-pulse rounded-2xl border border-border bg-surface" />
            <div className="h-56 animate-pulse rounded-2xl border border-border bg-surface" />
          </div>
        </div>
      </section>
    );
  }

  // State 2: Error + Retry
  if (error !== null) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink">
          تعذّر تحميل تفاصيل جمعية الحي
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{error}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => void loadPool()}
            className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
          >
            <RotateCcw className="h-4 w-4" />
            إعادة المحاولة
          </button>
          <Link
            href="/"
            className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
          >
            <ArrowRight className="h-4 w-4" />
            العودة إلى جمعيات الأحياء
          </Link>
        </div>
      </section>
    );
  }

  // State 3: Empty / Not Found
  if (pool === null) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-brand">
          <MapPin className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink">
          لم نجد جمعية حي بهذا الرابط
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          قد تكون الجمعية انتهت أو أُزيل الرابط. يمكنك العودة لتصفح الحملات
          النشطة في الأحياء أو فتح جمعية جديدة من مورّد موثّق قانونياً.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
          >
            <ArrowRight className="h-4 w-4" />
            تصفح جمعيات الأحياء
          </Link>
          <Link
            href="/create"
            className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
          >
            <PlusCircle className="h-4 w-4 text-accent" />
            افتح جمعية جديدة لحيك
          </Link>
        </div>
      </section>
    );
  }

  // State 4: Success
  const displayedClaimedUnits = Math.min(
    pool.maxUnits,
    pool.claimedUnits + optimisticAddedUnits
  );
  const ringPreviewUnits =
    activeReceipt === null &&
    optimisticAddedUnits === 0 &&
    pool.status === "OPEN"
      ? previewUnits
      : 0;
  const canBookAnother =
    pool.status === "OPEN" && pool.claimedUnits < pool.maxUnits;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Breadcrumb Navigation */}
      <nav aria-label="مسار الصفحة" className="flex flex-wrap items-center gap-2 text-xs font-semibold sm:text-sm">
        <Link
          href="/"
          className="pressable inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-brand hover:bg-surface-subtle"
        >
          <ArrowRight className="h-4 w-4" />
          جمعيات الأحياء
        </Link>
        <span className="text-border">/</span>
        <span className="text-ink-muted">
          {pool.city} · {pool.neighborhood}
        </span>
      </nav>

      <div className="mt-5 grid items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Primary Column: Campaign Header + Live Price-Drop Ring + Logs */}
        <div className="space-y-6">
          {/* Campaign Hero Ledger Card */}
          <article className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
              <Image
                src={pool.imageUrl}
                alt={pool.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover"
              />
              <div className="absolute top-3 start-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold text-canvas backdrop-blur-sm">
                  <MapPin className="h-3.5 w-3.5 text-accent" />
                  {pool.city} · {pool.neighborhood}
                </span>
                <span className="rounded-full bg-surface/95 px-3 py-1 text-xs font-semibold text-ink">
                  {CATEGORY_LABELS[pool.category]}
                </span>
              </div>

              <div className="absolute top-3 end-3">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold backdrop-blur-sm ${getStatusBadgeStyle(
                    pool.status
                  )}`}
                >
                  {STATUS_LABELS[pool.status]}
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {pool.supplierVerified ? (
                  <Link
                    href="/suppliers"
                    className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold-soft px-3 py-1 text-xs font-bold text-ink hover:border-gold"
                  >
                    <ShieldCheck className="h-4 w-4 text-gold" />
                    مورّد موثّق قانونياً: {pool.supplierName}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle px-3 py-1 text-xs font-semibold text-ink-muted">
                    {pool.supplierName}
                  </span>
                )}

                <span className="tabular-nums text-xs font-semibold text-ink-muted">
                  الوحدة: {pool.unitLabel}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold leading-snug text-ink sm:text-3xl">
                {pool.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
                {pool.description}
              </p>

              {/* Pickup Point & Deadline Ledger Strip */}
              <div className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
                <div className="flex items-start gap-2.5 rounded-xl bg-surface-subtle/70 p-3.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <span className="block text-xs font-medium text-ink-muted">
                      نقطة التسليم المعتمدة بالحي
                    </span>
                    <span className="mt-0.5 block text-xs font-bold leading-relaxed text-ink sm:text-sm">
                      {pool.pickupPoint}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl bg-surface-subtle/70 p-3.5">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <div>
                    <span className="block text-xs font-medium text-ink-muted">
                      موعد إغلاق الحملة وتثبيت الطلب
                    </span>
                    <span className="tabular-nums mt-0.5 block text-xs font-bold text-ink sm:text-sm">
                      {formatArabicTimestamp(pool.expiresAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* Centerpiece: Live Price-Drop Ring synced with JoinPanel preview & Optimistic UI */}
          <div className="space-y-2">
            {optimisticAddedUnits > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent-soft px-3 py-1 text-xs font-bold text-ink">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                جارٍ تثبيت حصتك في سجل الحي...
              </div>
            )}
            <LivePriceDropRing
              title={pool.title}
              neighborhoodLabel={`${pool.city} · ${pool.neighborhood}`}
              supplierName={
                pool.supplierVerified
                  ? `${pool.supplierName} (موثّق قانونياً)`
                  : pool.supplierName
              }
              unitLabel={pool.unitLabel}
              basePriceCents={pool.basePriceCents}
              maxUnits={pool.maxUnits}
              initialClaimedUnits={pool.claimedUnits}
              claimedUnitsOverride={displayedClaimedUnits}
              previewAdditionalUnits={ringPreviewUnits}
              tiers={pool.tiers}
            />
          </div>

          {/* Pool Status Lifecycle & Audit Timeline */}
          <PoolStatusTimeline
            currentStatus={pool.status}
            statusLogs={pool.statusLogs}
          />
        </div>

        {/* Sticky Secondary Column: Join Form OR Pickup Pass + Recent Neighbors */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          {activeReceipt !== null ? (
            <NeighborhoodPickupPass
              receipt={activeReceipt}
              canBookAnother={canBookAnother}
              onBookAnother={() => setActiveReceipt(null)}
            />
          ) : (
            <JoinPoolPanel
              pool={pool}
              isAuthenticated={viewer?.isAuthenticated ?? false}
              viewerRole={viewer?.role ?? null}
              defaultNeighborName={viewer?.displayName ?? ""}
              defaultPhone={viewer?.phone ?? ""}
              onPreviewUnitsChange={handlePreviewUnitsChange}
              onOptimisticJoinStart={handleOptimisticJoinStart}
              onOptimisticJoinRollback={handleOptimisticJoinRollback}
              onJoinSuccess={handleJoinSuccess}
            />
          )}

          {/* Privacy-Safe Recent Joined Neighbors Ledger (Abbreviated displayName ONLY) */}
          <section
            aria-label="سجل الجيران المنضمين مؤخراً"
            className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-brand" />
                <h2 className="text-base font-bold text-ink">
                  الجيران المنضمون مؤخراً
                </h2>
              </div>
              <span className="tabular-nums rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-bold text-brand">
                {pool.participations.length} مشاركين
              </span>
            </div>

            {pool.participations.length === 0 ? (
              <p className="mt-4 rounded-xl bg-surface-subtle/60 p-4 text-center text-xs leading-relaxed text-ink-muted">
                لا توجد حجوزات مسجّلة بعد — كن أول جار في {pool.neighborhood}{" "}
                يفتتح هذه الجمعية!
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {pool.participations.map((neighbor) => (
                  <li
                    key={neighbor.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm first:pt-1 last:pb-1"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-bold text-brand">
                        {neighbor.displayName.charAt(0)}
                      </span>
                      <div>
                        <p className="font-semibold text-ink">
                          {neighbor.displayName}
                        </p>
                        <time
                          dateTime={neighbor.joinedAt}
                          className="tabular-nums block text-[11px] text-ink-muted"
                        >
                          {formatArabicTimestamp(neighbor.joinedAt)}
                        </time>
                      </div>
                    </div>

                    <span className="tabular-nums rounded-full bg-surface-subtle px-3 py-1 text-xs font-bold text-ink">
                      {neighbor.units} {neighbor.units === 1 ? "حصة" : "حصص"}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-3 border-t border-border pt-3 text-[11px] leading-relaxed text-ink-muted">
              تُعرض الأسماء المختصرة فقط دون أي أرقام هواتف حفاظاً على خصوصية
              أهالي الحي.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
