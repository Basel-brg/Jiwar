import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOverview } from "@/modules/admin/server/overview";
import { ADMIN_TABS, AdminTabs, type AdminTabId } from "@/modules/admin/ui/AdminTabs";
import { OverviewPanel } from "@/modules/admin/ui/OverviewPanel";
import { SuppliersPanel } from "@/modules/admin/ui/SuppliersPanel";
import { PoolsPanel } from "@/modules/admin/ui/PoolsPanel";
import { PickupsPanel } from "@/modules/admin/ui/PickupsPanel";
import { LogoutButton } from "@/modules/supplier/ui/LogoutButton";

export const metadata: Metadata = { title: "لوحة الإدارة" };
export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function resolveTab(raw: string | undefined): AdminTabId {
  const found = ADMIN_TABS.find((t) => t.id === raw);
  return found === undefined ? "overview" : found.id;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSessionUser();
  if (session === null) redirect("/login?redirect=/admin");
  if (session.role === "SUPPLIER") redirect("/supplier");

  const sp = await searchParams;
  const tab = resolveTab(first(sp.tab));

  const [pendingCount, overview] = await Promise.all([
    prisma.supplier.count({ where: { verificationStatus: "PENDING" } }),
    tab === "overview" ? getOverview() : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">لوحة إدارة جِوار</h1>
          <p className="mt-1 text-sm text-ink-muted">{session.email}</p>
        </div>
        <LogoutButton />
      </header>

      <AdminTabs active={tab} pendingCount={pendingCount} />

      {tab === "overview" && overview !== null && <OverviewPanel data={overview} />}
      {tab === "suppliers" && (
        <SuppliersPanel initialStatus={first(sp.status)} initialSelected={first(sp.supplier)} />
      )}
      {tab === "pools" && (
        <PoolsPanel
          initialQuery={first(sp.q) ?? ""}
          initialStatus={first(sp.status)}
          initialCity={first(sp.city) ?? ""}
          initialSelected={first(sp.pool)}
        />
      )}
      {tab === "pickups" && <PickupsPanel initialCode={first(sp.code) ?? ""} />}
    </div>
  );
}
