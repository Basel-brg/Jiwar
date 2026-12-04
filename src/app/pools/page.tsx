import { Suspense } from "react";
import type { Metadata } from "next";
import { HomeShowcase } from "@/features/pools/ui/HomeShowcase";
import { PoolCardSkeleton } from "@/features/pools/ui/PoolCard";

export const metadata: Metadata = {
  title: "حملات الأحياء المفتوحة",
  description: "تصفّح حملات الشراء الجماعي المفتوحة في حيك وانضم لجيرانك بسعر الجملة.",
};

function PoolsPageFallback() {
  return (
    <section
      aria-busy="true"
      aria-label="جاري تحميل حملات الأحياء"
      className="mx-auto max-w-7xl px-4 py-10 pb-20 sm:px-6 lg:px-8 lg:py-14"
    >
      <div className="mb-6 space-y-2">
        <div className="h-8 w-64 animate-pulse rounded-xl bg-surface-subtle" />
        <div className="h-4 w-80 animate-pulse rounded-lg bg-surface-subtle" />
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <PoolCardSkeleton />
        <PoolCardSkeleton />
        <PoolCardSkeleton />
      </div>
    </section>
  );
}

export default function PoolsPage() {
  return (
    <Suspense fallback={<PoolsPageFallback />}>
      <HomeShowcase variant="pools" />
    </Suspense>
  );
}
