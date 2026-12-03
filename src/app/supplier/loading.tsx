export default function SupplierLoading() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6" aria-busy="true" aria-label="جارٍ التحميل">
      <div className="h-24 animate-pulse rounded-2xl bg-surface-subtle" />
      <div className="flex gap-3">
        <div className="h-10 w-36 animate-pulse rounded-xl bg-surface-subtle" />
        <div className="h-10 w-36 animate-pulse rounded-xl bg-surface-subtle" />
      </div>
      <div className="h-40 animate-pulse rounded-2xl bg-surface-subtle" />
      <div className="h-40 animate-pulse rounded-2xl bg-surface-subtle" />
    </main>
  );
}
