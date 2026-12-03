import Link from "next/link";

export const ADMIN_TABS = [
  { id: "overview", label: "نظرة عامة" },
  { id: "suppliers", label: "توثيق المورّدين" },
  { id: "pools", label: "الجمعيات والشرائح" },
  { id: "pickups", label: "الاستلام والمشاركون" },
] as const;

export type AdminTabId = (typeof ADMIN_TABS)[number]["id"];

export function AdminTabs({ active, pendingCount }: { active: AdminTabId; pendingCount: number }) {
  return (
    <nav aria-label="أقسام لوحة الإدارة" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {ADMIN_TABS.map((tab) => {
          const isActive = tab.id === active;
          return (
            <li key={tab.id}>
              <Link
                href={`/admin?tab=${tab.id}`}
                aria-current={isActive ? "page" : undefined}
                className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                  isActive
                    ? "border-accent text-ink"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
                {tab.id === "suppliers" && pendingCount > 0 && (
                  <span className="rounded-full border border-gold/50 bg-gold-soft px-2 py-0.5 text-xs font-bold tabular-nums text-ink">
                    {pendingCount}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
