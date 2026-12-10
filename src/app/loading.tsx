import { PoolCardSkeleton } from "@/features/pools/ui/PoolCard";

export default function HomeLoading() {
  return (
    <div aria-busy="true" aria-label="جاري تحميل جمعيات الأحياء">
      <section className="border-b border-border bg-surface-subtle/50">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-8 lg:py-16">
          <div className="animate-pulse space-y-6">
            <div className="space-y-3">
              <div className="h-10 w-11/12 rounded-xl bg-surface-subtle sm:h-12" />
              <div className="h-10 w-4/5 rounded-xl bg-surface-subtle sm:h-12" />
            </div>

            <div className="space-y-2">
              <div className="h-4 w-full max-w-xl rounded bg-surface-subtle" />
              <div className="h-4 w-5/6 max-w-lg rounded bg-surface-subtle" />
              <div className="h-4 w-2/3 max-w-md rounded bg-surface-subtle" />
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <div className="h-12 w-48 rounded-xl bg-surface-subtle" />
              <div className="h-12 w-52 rounded-xl border border-border bg-surface" />
            </div>

            <div className="flex flex-wrap gap-4 border-t border-border pt-5">
              <div className="h-4 w-44 rounded bg-surface-subtle" />
              <div className="h-4 w-48 rounded bg-surface-subtle" />
              <div className="h-4 w-40 rounded bg-surface-subtle" />
            </div>
          </div>

          <div className="animate-pulse rounded-2xl border border-border bg-surface p-6 sm:p-7">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="space-y-2">
                <div className="h-5 w-52 rounded bg-surface-subtle" />
                <div className="h-3.5 w-32 rounded bg-surface-subtle" />
              </div>
              <div className="h-6 w-32 rounded-full bg-surface-subtle" />
            </div>

            <div className="mt-6 grid items-center gap-6 sm:grid-cols-[236px_1fr]">
              <div className="mx-auto h-[236px] w-[236px] rounded-full border-[14px] border-surface-subtle bg-canvas" />
              <div className="space-y-3">
                <div className="h-11 w-full rounded-xl bg-surface-subtle" />
                <div className="h-11 w-full rounded-xl bg-surface-subtle" />
                <div className="h-11 w-full rounded-xl bg-surface-subtle" />
                <div className="h-12 w-full rounded-xl bg-surface-subtle" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid animate-pulse divide-y divide-border lg:grid-cols-3 lg:divide-x lg:divide-y-0 lg:divide-x-reverse">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="flex items-start gap-4 py-5 first:pt-0 last:pb-0 lg:px-8 lg:py-0 lg:first:ps-0 lg:last:pe-0"
              >
                <div className="h-10 w-10 shrink-0 rounded-xl bg-surface-subtle" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 w-48 rounded bg-surface-subtle" />
                  <div className="h-4 w-full rounded bg-surface-subtle" />
                  <div className="h-4 w-4/5 rounded bg-surface-subtle" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex animate-pulse flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="h-8 w-64 rounded-lg bg-surface-subtle" />
            <div className="h-4 w-80 rounded bg-surface-subtle" />
          </div>
          <div className="h-10 w-52 rounded-xl border border-border bg-surface" />
        </div>

        <div className="mt-6 animate-pulse rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {[0, 1, 2, 3, 4].map((chip) => (
                <div
                  key={chip}
                  className="h-8 w-16 rounded-full bg-surface-subtle"
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {[0, 1, 2, 3, 4].map((chip) => (
                <div
                  key={chip}
                  className="h-8 w-24 rounded-full bg-surface-subtle"
                />
              ))}
            </div>
            <div className="flex gap-2">
              <div className="h-10 w-44 rounded-xl bg-surface-subtle" />
              <div className="h-10 w-48 rounded-xl bg-surface-subtle" />
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <PoolCardSkeleton />
          <PoolCardSkeleton />
          <PoolCardSkeleton />
          <PoolCardSkeleton />
        </div>
      </section>
    </div>
  );
}
