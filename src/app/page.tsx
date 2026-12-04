import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { HomeShowcase } from "@/features/pools/ui/HomeShowcase";
import { PoolCardSkeleton } from "@/features/pools/ui/PoolCard";

function HomePageSuspenseFallback() {
  return (
    <div aria-busy="true" aria-label="جاري تهيئة الصفحة الرئيسية">
      {/* Hero Skeleton */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="animate-pulse space-y-6 lg:col-span-5">
            <div className="space-y-3">
              <div className="h-10 w-11/12 rounded-xl bg-surface-subtle sm:h-12" />
              <div className="h-10 w-4/5 rounded-xl bg-surface-subtle sm:h-12" />
            </div>
            <div className="space-y-2">
              <div className="h-4 w-full max-w-xl rounded bg-surface-subtle" />
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="h-12 w-44 rounded-xl bg-surface-subtle" />
              <div className="h-12 w-48 rounded-xl border border-border bg-surface" />
            </div>
          </div>

          <div className="animate-pulse rounded-3xl border border-border bg-surface p-6 lg:col-span-7">
            <div className="h-80 rounded-2xl bg-surface-subtle/70" />
          </div>
        </div>
      </section>

      {/* Pools Grid Skeleton (3 columns) */}
      <section className="mx-auto max-w-7xl px-4 py-10 pb-20 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-6 space-y-2">
          <div className="h-8 w-64 rounded-xl bg-surface-subtle animate-pulse" />
          <div className="h-4 w-96 rounded-lg bg-surface-subtle animate-pulse" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <PoolCardSkeleton />
          <PoolCardSkeleton />
          <PoolCardSkeleton />
        </div>
      </section>
    </div>
  );
}

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Signed-in users skip the marketing landing and go to their own area:
  // neighbors to verified suppliers, suppliers to their portal, admins to the admin dashboard.
  // Guests stay on the landing. redirect() is intentionally outside try/catch.
  const session = await getSessionUser().catch(() => null);
  if (session !== null) {
    if (session.role === "USER") {
      redirect("/suppliers");
    }
    if (session.role === "SUPPLIER") {
      redirect("/supplier");
    }
    if (session.role === "ADMIN") {
      redirect("/admin");
    }
  }

  return (
    <Suspense fallback={<HomePageSuspenseFallback />}>
      <HomeShowcase />
    </Suspense>
  );
}
