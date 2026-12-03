"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  MapPin,
  Package,
  PlusCircle,
  RotateCcw,
  Truck,
  Users,
} from "lucide-react";
import { formatUsdFromCents } from "@/lib/pricing";
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
} from "@/modules/pools/ui/public-api";
import { formatArabicTimestamp } from "@/modules/participation/ui/PoolStatusTimeline";
import type { PoolCategory, PoolStatus } from "@/types/contracts";

interface StatusLogEntry {
  id: string;
  fromStatus: PoolStatus | null;
  toStatus: PoolStatus;
  note: string;
  createdAt: string;
}

interface OrderPoolInfo {
  id: string;
  slug: string;
  title: string;
  category: PoolCategory;
  unitLabel: string;
  city: string;
  neighborhood: string;
  pickupPoint: string;
  pickupWindow: string | null;
  imageUrl: string;
  maxUnits: number;
  claimedUnits: number;
  status: PoolStatus;
  expiresAt: string;
  supplierName: string;
  statusLogs: StatusLogEntry[];
}

interface UserParticipationOrder {
  id: string;
  neighborName: string;
  units: number;
  pickupCode: string;
  isPickedUp: boolean;
  pickedUpAt: string | null;
  createdAt: string;
  unitPriceCents: number;
  totalPriceCents: number;
  pool: OrderPoolInfo;
}

interface CreatedPoolOrder extends OrderPoolInfo {
  createdAt: string;
  activePriceCents: number;
}

interface MyOrdersPayload {
  user: {
    userId: string;
    email: string;
    displayName: string | null;
    phone: string | null;
    role: "USER" | "SUPPLIER" | "ADMIN";
  };
  participations: UserParticipationOrder[];
  createdPools: CreatedPoolOrder[];
}

type OrdersTab = "awaiting_delivery" | "all" | "open" | "delivered" | "created";

const DELIVERY_STEPS: readonly { key: PoolStatus; label: string }[] = [
  { key: "OPEN", label: "جاري التجميع" },
  { key: "LOCKED", label: "اكتمل العدد" },
  { key: "SHIPPING", label: "في طريق التوصيل" },
  { key: "DELIVERED", label: "تم التسليم" },
];

function getStepIndex(status: PoolStatus): number {
  switch (status) {
    case "OPEN":
      return 0;
    case "LOCKED":
      return 1;
    case "SHIPPING":
      return 2;
    case "DELIVERED":
      return 3;
  }
}

function getStatusPillClass(status: PoolStatus): string {
  switch (status) {
    case "OPEN":
      return "border-accent/30 bg-accent-soft text-accent";
    case "LOCKED":
      return "border-gold/30 bg-gold-soft text-gold";
    case "SHIPPING":
      return "border-brand/30 bg-brand/10 text-brand";
    case "DELIVERED":
      return "border-success/30 bg-success/10 text-success";
  }
}

function isValidTab(raw: string | null): raw is OrdersTab {
  return (
    raw === "awaiting_delivery" ||
    raw === "all" ||
    raw === "open" ||
    raw === "delivered" ||
    raw === "created"
  );
}

function DeliveryStepper({ status }: { status: PoolStatus }) {
  const currentIdx = getStepIndex(status);
  return (
    <ol
      aria-label="مراحل اكتمال الجمعية والتوصيل"
      className="grid grid-cols-4 gap-2 pt-1"
    >
      {DELIVERY_STEPS.map((step, idx) => {
        const completed = idx < currentIdx;
        const current = idx === currentIdx;
        return (
          <li key={step.key} className="space-y-1.5">
            <div
              className={`h-1.5 w-full rounded-full transition-colors ${
                completed || current ? "bg-brand" : "bg-surface-subtle"
              }`}
            />
            <p
              className={`text-[11px] leading-tight ${
                current
                  ? "font-bold text-brand"
                  : completed
                    ? "font-medium text-ink"
                    : "text-ink-muted"
              }`}
            >
              {step.label}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function MyOrdersView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: OrdersTab = isValidTab(rawTab) ? rawTab : "awaiting_delivery";

  const [data, setData] = useState<MyOrdersPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/my-orders", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login?redirect=/my-orders");
        return;
      }
      if (!res.ok) {
        throw new Error("تعذّر تحميل حجوزاتك وحالة التوصيل حالياً.");
      }
      const payload = (await res.json()) as MyOrdersPayload;
      setData(payload);
    } catch (err) {
      setError(
        err instanceof Error && err.message.length > 0
          ? err.message
          : "حدث خطأ غير متوقع أثناء تحميل طلباتك."
      );
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  function setTab(nextTab: OrdersTab) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  async function copyPickupCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 1800);
    } catch {
      // Clipboard might be unavailable in restricted contexts.
    }
  }

  const awaitingDeliveryItems = useMemo(() => {
    if (data === null) return [];
    return data.participations.filter(
      (item) => item.pool.status === "LOCKED" || item.pool.status === "SHIPPING"
    );
  }, [data]);

  const openItems = useMemo(() => {
    if (data === null) return [];
    return data.participations.filter((item) => item.pool.status === "OPEN");
  }, [data]);

  const deliveredItems = useMemo(() => {
    if (data === null) return [];
    return data.participations.filter((item) => item.pool.status === "DELIVERED");
  }, [data]);

  const visibleParticipations = useMemo(() => {
    if (data === null) return [];
    switch (activeTab) {
      case "awaiting_delivery":
        return awaitingDeliveryItems;
      case "open":
        return openItems;
      case "delivered":
        return deliveredItems;
      case "all":
        return data.participations;
      case "created":
        return [];
    }
  }, [activeTab, awaitingDeliveryItems, data, deliveredItems, openItems]);

  // Loading state
  if (isLoading) {
    return (
      <section
        aria-busy="true"
        aria-label="جارٍ تحميل طلباتك وتتبّع التوصيل"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="h-9 w-64 animate-pulse rounded-xl bg-surface-subtle" />
        <div className="mt-3 h-4 w-full max-w-lg animate-pulse rounded bg-surface-subtle" />
        <div className="mt-6 flex gap-2">
          <div className="h-10 w-44 animate-pulse rounded-xl bg-surface-subtle" />
          <div className="h-10 w-28 animate-pulse rounded-xl bg-surface-subtle" />
          <div className="h-10 w-28 animate-pulse rounded-xl bg-surface-subtle" />
        </div>
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface" />
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface" />
        </div>
      </section>
    );
  }

  // Error state
  if (error !== null || data === null) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink">تعذّر تحميل طلباتك</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {error ?? "حدث خطأ غير متوقع أثناء الاتصال بالخادم."}
        </p>
        <button
          type="button"
          onClick={() => void loadOrders()}
          className="pressable mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
        >
          <RotateCcw className="h-4 w-4" />
          إعادة المحاولة
        </button>
      </section>
    );
  }

  const tabs: { id: OrdersTab; label: string; count: number }[] = [
    {
      id: "awaiting_delivery",
      label: "مكتمل وبانتظار التوصيل",
      count: awaitingDeliveryItems.length,
    },
    { id: "all", label: "جميع حجوزاتي", count: data.participations.length },
    { id: "open", label: "قيد التجميع", count: openItems.length },
    { id: "delivered", label: "تم التسليم", count: deliveredItems.length },
    { id: "created", label: "جمعيات أنشأتها", count: data.createdPools.length },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
            طلباتي وتتبّع التوصيل
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
            أهلاً {data.user.displayName ?? data.user.email} — تابع هنا التجمّعات التي
            اكتمل عددها وبانتظار التوصيل، أكواد الاستلام الخاصة بك، والجمعيات التي
            أنشأتها لحيك.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/create"
            className="pressable inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
          >
            <PlusCircle className="h-4 w-4" />
            افتح جمعية لحيك
          </Link>
          <Link
            href="/"
            className="pressable inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
          >
            تصفح الحملات
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* URL-Synced Filter Tabs */}
      <div
        role="tablist"
        aria-label="تصفية طلباتي حسب الحالة"
        className="mt-6 flex flex-wrap gap-2"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(tab.id)}
              className={`pressable inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "border-brand bg-brand text-canvas"
                  : "border-border bg-surface text-ink hover:border-brand/40"
              }`}
            >
              {tab.id === "awaiting_delivery" && (
                <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{tab.label}</span>
              <span
                className={`tabular-nums rounded-full px-2 py-0.5 text-xs font-bold ${
                  active
                    ? "bg-canvas/20 text-canvas"
                    : "bg-surface-subtle text-ink-muted"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Created Pools Tab */}
      {activeTab === "created" ? (
        data.createdPools.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border bg-surface p-10 text-center">
            <Users className="mx-auto h-10 w-10 text-ink-muted" />
            <h2 className="mt-4 text-lg font-bold text-ink">
              لم تفتح أي جمعية لحيك بعد
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              اختر عرضاً من مورّد موثّق وافتح جمعية لحيك ليشاركك الجيران وتنخفض
              التكلفة على الجميع.
            </p>
            <Link
              href="/create"
              className="pressable mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
            >
              <PlusCircle className="h-4 w-4" />
              افتح أول جمعية لحيك
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {data.createdPools.map((pool) => {
              const latestLog = pool.statusLogs[0] ?? null;
              return (
                <article
                  key={pool.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="relative aspect-[16/10] w-28 shrink-0 overflow-hidden rounded-xl bg-surface-subtle">
                        <Image
                          src={pool.imageUrl}
                          alt={pool.title}
                          fill
                          sizes="112px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-ink-muted">
                            {CATEGORY_LABELS[pool.category]} · {pool.supplierName}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStatusPillClass(pool.status)}`}
                          >
                            {STATUS_LABELS[pool.status]}
                          </span>
                        </div>
                        <h2 className="mt-1 truncate text-base font-bold text-ink">
                          {pool.title}
                        </h2>
                        <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                          {pool.city} — {pool.neighborhood} ({pool.pickupPoint})
                        </p>
                      </div>
                    </div>

                    <DeliveryStepper status={pool.status} />

                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-subtle/60 p-3 text-xs">
                      <div>
                        <span className="block text-ink-muted">الحصص المحجوزة</span>
                        <span className="tabular-nums mt-0.5 block text-sm font-bold text-ink">
                          {pool.claimedUnits} / {pool.maxUnits} {pool.unitLabel}
                        </span>
                      </div>
                      <div>
                        <span className="block text-ink-muted">السعر الحالي</span>
                        <span className="tabular-nums mt-0.5 block text-sm font-bold text-brand">
                          {formatUsdFromCents(pool.activePriceCents)}
                        </span>
                      </div>
                    </div>

                    {latestLog !== null && (
                      <p className="rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-xs text-ink-muted">
                        <span className="font-semibold text-ink">آخر تحديث: </span>
                        {latestLog.note} ·{" "}
                        <time
                          dateTime={latestLog.createdAt}
                          className="tabular-nums"
                        >
                          {formatArabicTimestamp(latestLog.createdAt)}
                        </time>
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                    <span className="tabular-nums text-xs text-ink-muted">
                      أُنشئت {formatArabicTimestamp(pool.createdAt)}
                    </span>
                    <Link
                      href={`/pools/${pool.slug}`}
                      className="pressable inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-hover"
                    >
                      عرض صفحة الجمعية
                      <ArrowLeft className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : visibleParticipations.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-border bg-surface p-10 text-center">
          {activeTab === "awaiting_delivery" ? (
            <Truck className="mx-auto h-10 w-10 text-brand" />
          ) : (
            <Package className="mx-auto h-10 w-10 text-ink-muted" />
          )}
          <h2 className="mt-4 text-lg font-bold text-ink">
            {activeTab === "awaiting_delivery"
              ? "لا توجد تجمّعات مكتملة بانتظار التوصيل حالياً"
              : "لا توجد حجوزات في هذا التصنيف"}
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            {activeTab === "awaiting_delivery"
              ? "بمجرد اكتمال عدد أي جمعية انضممت إليها ستظهر هنا مباشرة مع خط زمني لحظي لمراحل التوصيل وموعد التسليم."
              : "تصفّح حملات الأحياء المفتوحة وانضم للجمعية المناسبة لحيك لتخفيض السعر."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {activeTab === "awaiting_delivery" && data.participations.length > 0 && (
              <button
                type="button"
                onClick={() => setTab("all")}
                className="pressable inline-flex items-center gap-2 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50"
              >
                عرض جميع حجوزاتي ({data.participations.length})
              </button>
            )}
            <Link
              href="/"
              className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
            >
              تصفّح حملات الأحياء
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {visibleParticipations.map((order) => {
            const latestLog = order.pool.statusLogs[0] ?? null;
            const awaitingDelivery =
              order.pool.status === "LOCKED" || order.pool.status === "SHIPPING";

            return (
              <article
                key={order.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="relative aspect-[16/10] w-28 shrink-0 overflow-hidden rounded-xl bg-surface-subtle">
                      <Image
                        src={order.pool.imageUrl}
                        alt={order.pool.title}
                        fill
                        sizes="112px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-ink-muted">
                          {order.pool.supplierName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStatusPillClass(order.pool.status)}`}
                        >
                          {order.pool.status === "LOCKED" && (
                            <Lock className="h-3 w-3" />
                          )}
                          {order.pool.status === "SHIPPING" && (
                            <Truck className="h-3 w-3" />
                          )}
                          {order.pool.status === "DELIVERED" && (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {STATUS_LABELS[order.pool.status]}
                        </span>
                      </div>
                      <h2 className="mt-1 truncate text-base font-bold text-ink">
                        {order.pool.title}
                      </h2>
                      <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                        {order.pool.city} — {order.pool.neighborhood} ·{" "}
                        {order.pool.pickupPoint}
                      </p>
                    </div>
                  </div>

                  {/* 4-Stage Delivery Stepper */}
                  <DeliveryStepper status={order.pool.status} />

                  {awaitingDelivery && (
                    <div className="rounded-xl border border-gold/30 bg-gold-soft/50 px-3.5 py-2.5 text-xs leading-relaxed text-ink">
                      <span className="font-bold text-gold">
                        {order.pool.status === "LOCKED"
                          ? "اكتمل العدد وبانتظار شحن المورّد: "
                          : "الشحنة في طريقها إلى نقطة الاستلام: "}
                      </span>
                      {order.pool.pickupWindow
                        ? `نافذة التسليم المتوقعة: ${order.pool.pickupWindow}`
                        : "سيتم تحديث نافذة التسليم فور انطلاق التوصيل."}
                    </div>
                  )}

                  {/* Pickup Code + Pricing Summary */}
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-subtle/60 p-3.5">
                    <div>
                      <span className="block text-[11px] text-ink-muted">
                        كود الاستلام الخاص بك
                      </span>
                      <div className="mt-1 flex items-center gap-1.5">
                        <code
                          dir="ltr"
                          className="font-mono text-sm font-bold tracking-wider text-brand"
                        >
                          {order.pickupCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => void copyPickupCode(order.pickupCode)}
                          aria-label={`نسخ كود الاستلام ${order.pickupCode}`}
                          className="pressable rounded-md border border-border bg-canvas p-1 text-ink-muted hover:text-brand"
                        >
                          {copiedCode === order.pickupCode ? (
                            <Check className="h-3.5 w-3.5 text-success" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="text-end">
                      <span className="block text-[11px] text-ink-muted">
                        حجزك ({order.units} {order.pool.unitLabel})
                      </span>
                      <span className="tabular-nums mt-1 block text-sm font-bold text-ink">
                        {formatUsdFromCents(order.totalPriceCents)}
                      </span>
                    </div>
                  </div>

                  {latestLog !== null && (
                    <div className="flex items-start gap-2 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-xs text-ink-muted">
                      <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                      <div>
                        <span className="font-semibold text-ink">
                          {latestLog.note}
                        </span>
                        <time
                          dateTime={latestLog.createdAt}
                          className="tabular-nums mt-0.5 block text-[11px]"
                        >
                          {formatArabicTimestamp(latestLog.createdAt)}
                        </time>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <Link
                    href={`/track?code=${encodeURIComponent(order.pickupCode)}`}
                    className="pressable inline-flex items-center gap-1.5 rounded-lg bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/15"
                  >
                    <Truck className="h-3.5 w-3.5" />
                    تتبّع بالتفصيل
                  </Link>
                  <Link
                    href={`/pools/${order.pool.slug}`}
                    className="pressable inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-brand"
                  >
                    صفحة الجمعية
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
