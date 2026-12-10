import {
  Check,
  Clock,
  Lock,
  PackageCheck,
  Truck,
  Users,
} from "lucide-react";
import {
  STATUS_LABELS,
  type PoolStatusLogView,
} from "@/features/pools/schemas";
import type { PoolStatus } from "@/types/contracts";

interface TimelineStepDefinition {
  status: PoolStatus;
  title: string;
  description: string;
}

const TIMELINE_STEPS: readonly TimelineStepDefinition[] = [
  {
    status: "OPEN",
    title: "مفتوحة للانضمام",
    description: "يتجمع الجيران لتخفيض شريحة السعر",
  },
  {
    status: "LOCKED",
    title: "اكتمل العدد وقُفل السعر",
    description: "تثبيت سعر الجملة النهائي للحي",
  },
  {
    status: "SHIPPING",
    title: "قيد التوصيل لنقطة الحي",
    description: "الشحنة الموحّدة في الطريق من المورّد المعتمد",
  },
  {
    status: "DELIVERED",
    title: "تم التسليم في نقطة الحي",
    description: "جاهز للاستلام عبر مطابقة كود JW-XXXXXXXX",
  },
];

function renderStepIcon(status: PoolStatus, className: string) {
  switch (status) {
    case "OPEN":
      return <Users className={className} />;
    case "LOCKED":
      return <Lock className={className} />;
    case "SHIPPING":
      return <Truck className={className} />;
    case "DELIVERED":
      return <PackageCheck className={className} />;
    case "EXPIRED":
      return <Clock className={className} />;
  }
}

export function formatArabicTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat("ar-SY-u-nu-latn", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

interface PoolStatusTimelineProps {
  currentStatus: PoolStatus;
  statusLogs: readonly PoolStatusLogView[];
}

export function PoolStatusTimeline({
  currentStatus,
  statusLogs,
}: PoolStatusTimelineProps) {
  const rawIndex = TIMELINE_STEPS.findIndex(
    (step) => step.status === currentStatus
  );
  const currentIndex = rawIndex >= 0 ? rawIndex : 0;

  const sortedLogs = [...statusLogs].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    if (Number.isNaN(timeA) || Number.isNaN(timeB)) {
      return 0;
    }
    return timeA - timeB;
  });

  const latestLogByStatus = new Map<PoolStatus, PoolStatusLogView>();
  for (const log of sortedLogs) {
    latestLogByStatus.set(log.status, log);
  }

  return (
    <section
      aria-label="الخط الزمني لحالة الجمعية"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-lg font-bold text-ink sm:text-xl">
            الخط الزمني لحالة الجمعية
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            متابعة مراحل الحملة من فتح الطلب الجماعي وحتى التسليم في نقطة الحي
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            currentStatus === "DELIVERED"
              ? "border-success bg-success text-surface"
              : currentStatus === "EXPIRED"
                ? "border-border bg-surface-subtle text-ink-muted"
                : currentStatus === "SHIPPING"
                ? "border-accent/50 bg-accent-soft text-ink"
                : "border-brand/25 bg-brand/10 text-brand"
          }`}
        >
          {renderStepIcon(
            currentStatus,
            `h-3.5 w-3.5 ${currentStatus === "SHIPPING" ? "text-accent" : ""}`
          )}
          {STATUS_LABELS[currentStatus]}
        </span>
      </div>

      {currentStatus === "EXPIRED" && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-border bg-surface-subtle/60 px-4 py-3 text-sm leading-relaxed text-ink"
        >
          انتهت مهلة هذه الجمعية قبل اكتمال العدد، لذلك أُغلقت دون شحن ولم يُنفَّذ أي طلب.
        </div>
      )}

      {/* Architectural 4-Stage Stepper */}
      {currentStatus !== "EXPIRED" && (
      <ol className="mt-6 grid gap-4 md:grid-cols-4 md:gap-3">
        {TIMELINE_STEPS.map((step, index) => {
          const isCompleted =
            index < currentIndex ||
            (currentStatus === "DELIVERED" && index === currentIndex);
          const isCurrent = index === currentIndex;
          const isReached = index <= currentIndex;
          const stepLog = latestLogByStatus.get(step.status);
          const hasNext = index < TIMELINE_STEPS.length - 1;
          const nextReached = index < currentIndex;

          return (
            <li
              key={step.status}
              className="relative flex items-start gap-3.5 md:flex-col md:gap-3"
            >
              {/* Mobile Vertical Connector */}
              {hasNext && (
                <span
                  aria-hidden="true"
                  className={`absolute top-11 bottom-[-1rem] start-5 w-0.5 md:hidden ${
                    nextReached ? "bg-brand" : "bg-border"
                  }`}
                />
              )}

              {/* Step Node + Desktop Horizontal Connector */}
              <div className="relative z-10 flex w-auto shrink-0 items-center md:w-full">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isCurrent && currentStatus !== "DELIVERED"
                      ? "border-brand bg-brand text-canvas ring-4 ring-brand/15"
                      : isCompleted
                        ? currentStatus === "DELIVERED" && isCurrent
                          ? "border-success bg-success text-canvas ring-4 ring-success/15"
                          : "border-brand bg-brand text-canvas"
                        : "border-border bg-surface-subtle text-ink-muted"
                  }`}
                >
                  {index < currentIndex ? (
                    <Check className="h-4 w-4" strokeWidth={2.5} />
                  ) : (
                    renderStepIcon(step.status, "h-4 w-4")
                  )}
                </div>

                {hasNext && (
                  <div
                    aria-hidden="true"
                    className={`hidden h-0.5 flex-1 md:ms-2 md:block ${
                      nextReached ? "bg-brand" : "bg-border"
                    }`}
                  />
                )}
              </div>

              {/* Step Content Card */}
              <div
                className={`flex-1 rounded-xl border p-3.5 transition-colors md:w-full ${
                  isCurrent
                    ? "border-brand/40 bg-surface-subtle/75"
                    : isReached
                      ? "border-border bg-surface"
                      : "border-border/70 bg-surface-subtle/40 opacity-80"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="tabular-nums font-mono text-xs font-semibold text-ink-muted">
                    0{index + 1}
                  </span>

                  {isCurrent ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        currentStatus === "DELIVERED"
                          ? "bg-success text-surface"
                          : "border border-accent/50 bg-accent-soft text-ink"
                      }`}
                    >
                      {currentStatus === "DELIVERED"
                        ? "مكتمل للتسليم"
                        : "المرحلة الحالية"}
                    </span>
                  ) : isCompleted ? (
                    <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
                      مكتملة
                    </span>
                  ) : (
                    <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                      قادمة
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-sm font-bold text-ink">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {step.description}
                </p>

                {stepLog !== undefined && (
                  <p className="tabular-nums mt-2.5 inline-flex items-center gap-1 border-t border-border/70 pt-2 text-[11px] font-medium text-ink-muted">
                    <Clock className="h-3 w-3 shrink-0 text-brand" />
                    <span>{formatArabicTimestamp(stepLog.createdAt)}</span>
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      )}

      {/* Actual Status Logs Ledger */}
      <div className="mt-6 border-t border-border pt-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-ink">
            سجل التحديثات الفعلي للحملة
          </h3>
          <span className="tabular-nums text-xs font-medium text-ink-muted">
            {sortedLogs.length} تحديثات مسجّلة
          </span>
        </div>

        {sortedLogs.length === 0 ? (
          <div className="mt-3 rounded-xl border border-border bg-surface-subtle/50 px-4 py-3 text-xs text-ink-muted">
            لا توجد تحديثات إضافية مسجّلة بعد — الحملة في مرحلتها الحالية.
          </div>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {sortedLogs.map((log) => (
              <li
                key={log.id}
                className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-subtle/45 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      log.status === "DELIVERED"
                        ? "bg-success text-surface"
                        : log.status === "SHIPPING"
                          ? "border border-accent/50 bg-accent-soft text-ink"
                          : "bg-brand/10 text-brand"
                    }`}
                  >
                    {STATUS_LABELS[log.status]}
                  </span>
                  <p className="text-sm leading-relaxed text-ink">
                    {log.note.length > 0
                      ? log.note
                      : STATUS_LABELS[log.status]}
                  </p>
                </div>

                <time
                  dateTime={log.createdAt}
                  className="tabular-nums shrink-0 text-xs font-medium text-ink-muted"
                >
                  {formatArabicTimestamp(log.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
