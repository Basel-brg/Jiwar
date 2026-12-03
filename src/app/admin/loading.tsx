export default function AdminLoading() {
  return (
    <div
      className="mx-auto max-w-7xl animate-pulse space-y-6 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="جارٍ تحميل لوحة الإدارة"
    >
      <div className="h-8 w-56 rounded bg-surface-subtle" />
      <div className="h-11 w-full max-w-xl rounded bg-surface-subtle" />
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="h-56 rounded-2xl bg-surface-subtle" />
        <div className="space-y-6">
          <div className="h-32 rounded-2xl bg-surface-subtle" />
          <div className="h-32 rounded-2xl bg-surface-subtle" />
        </div>
      </div>
    </div>
  );
}
