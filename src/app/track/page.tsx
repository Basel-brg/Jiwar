import { Suspense } from "react";
import type { Metadata } from "next";
import {
  TrackBookingSkeleton,
  TrackBookingView,
} from "@/modules/participation/ui/TrackBookingView";
import { AwaitingDeliveryPoolsSection } from "@/features/participation/ui/AwaitingDeliveryPoolsSection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تتبع كود الاستلام والتجمعات المكتملة",
  description:
    "تتبّع حالة حجزك في جمعية الحي عبر كود الاستلام JW-XXXX، واستعرض التجمّعات المكتملة في انتظار التوصيل.",
};

function TrackPageFallback() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="animate-pulse rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="h-9 w-64 rounded-lg bg-surface-subtle" />
        <div className="mt-3 h-4 w-full max-w-lg rounded bg-surface-subtle" />
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="h-12 flex-1 rounded-xl bg-surface-subtle" />
          <div className="h-12 w-40 rounded-xl bg-surface-subtle" />
        </div>
      </div>

      <div className="mt-7">
        <TrackBookingSkeleton />
      </div>
    </div>
  );
}

export default function TrackPage() {
  return (
    <>
      <Suspense fallback={<TrackPageFallback />}>
        <TrackBookingView />
      </Suspense>
      <Suspense fallback={null}>
        <AwaitingDeliveryPoolsSection />
      </Suspense>
    </>
  );
}
