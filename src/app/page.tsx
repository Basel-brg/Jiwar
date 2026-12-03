import { Suspense } from "react";
import { HomeShowcase } from "@/modules/pools/ui/HomeShowcase";
import { PoolCardSkeleton } from "@/modules/pools/ui/PoolCard";

function HomePageSuspenseFallback() {
  return (
    <div aria-busy="true" aria-label="جاري تهيئة الصفحة الرئيسية">
      <section className="border-b border-border bg-surface-subtle/45">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-8 lg:py-16">
          <div className="animate-pulse space-y-6">
            <div className="space-y-3">
              <div className="h-10 w-11/12 rounded-xl bg-surface-subtle sm:h-12" />
              <div className="h-10 w-4/5 rounded-xl bg-surface-subtle sm:h-12" />
            </div>
            <div className="space-y-2">
              <div className="h-4 w-full max-w-xl rounded bg-surface-subtle" />
              <div className="h-4 w-5/6 max-w-lg rounded bg-surface-subtle" />
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="h-12 w-48 rounded-xl bg-surface-subtle" />
              <div className="h-12 w-52 rounded-xl border border-border bg-surface" />
            </div>
          </div>

          <div className="animate-pulse rounded-2xl border border-border bg-surface p-6 sm:p-7">
            <div className="h-72 rounded-xl bg-surface-subtle/70" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <PoolCardSkeleton />
          <PoolCardSkeleton />
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomePageSuspenseFallback />}>
      <HomeShowcase />
    </Suspense>
  );
}
