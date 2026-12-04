import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LogoutButton } from "@/modules/supplier/ui/LogoutButton";
import { getSupplierProfile } from "@/features/suppliers/server/service";
import { StatusPanel } from "@/features/suppliers/ui/portal/StatusPanel";
import { ServicesTab } from "@/features/suppliers/ui/portal/ServicesTab";
import { PoolsTab } from "@/features/suppliers/ui/portal/PoolsTab";

export const metadata: Metadata = { title: "لوحة المورّد" };
export const dynamic = "force-dynamic";

const STATUS_BADGE = {
  PENDING: { label: "قيد المراجعة", cls: "border border-gold/50 bg-gold-soft text-ink" },
  APPROVED: { label: "موثّق", cls: "bg-success text-surface" },
  REJECTED: { label: "مرفوض", cls: "bg-danger text-surface" },
  SUSPENDED: { label: "مجمّد", cls: "bg-danger text-surface" },
} as const;

export default async function SupplierPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const session = await getSessionUser();
  if (session === null) redirect("/login?redirect=/supplier");
  if (session.role === "ADMIN") redirect("/admin");
  if (session.role !== "SUPPLIER") redirect("/my-orders");

  const profile = await getSupplierProfile(session.supplierId);
  if (profile === null) redirect("/login?redirect=/supplier");

  const { tab } = await searchParams;
  const activeTab = tab === "pools" ? "pools" : "services";
  const badge = STATUS_BADGE[profile.status];
  const approved = profile.status === "APPROVED";

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-ink">{profile.companyName}</h1>
          <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
        </div>
        <LogoutButton />
      </header>

      {approved ? (
        <>
          <nav aria-label="أقسام لوحة المورّد" className="flex gap-2 border-b border-border">
            <Link
              href="/supplier?tab=services"
              aria-current={activeTab === "services" ? "page" : undefined}
              className={`pressable -mb-px border-b-2 px-4 py-2.5 text-sm font-semibold ${activeTab === "services" ? "border-brand text-brand" : "border-transparent text-ink-muted hover:text-ink"}`}
            >
              عروض الجملة
            </Link>
            <Link
              href="/supplier?tab=pools"
              aria-current={activeTab === "pools" ? "page" : undefined}
              className={`pressable -mb-px border-b-2 px-4 py-2.5 text-sm font-semibold ${activeTab === "pools" ? "border-brand text-brand" : "border-transparent text-ink-muted hover:text-ink"}`}
            >
              جمعياتي
            </Link>
          </nav>
          {activeTab === "services" ? <ServicesTab /> : <PoolsTab />}
        </>
      ) : (
        <StatusPanel profile={profile} />
      )}
    </main>
  );
}
