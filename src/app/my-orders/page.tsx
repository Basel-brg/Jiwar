import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { MyOrdersView } from "@/features/participation/ui/MyOrdersView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "طلباتي وتتبّع التوصيل",
  description:
    "تابع التجمّعات المكتملة في انتظار التوصيل، أكواد الاستلام الخاصة بك، والجمعيات التي أنشأتها لحيك.",
};

export default async function MyOrdersPage() {
  const session = await getSessionUser();
  if (session === null) {
    redirect("/login?redirect=/my-orders");
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-9 w-64 animate-pulse rounded-xl bg-surface-subtle" />
        </div>
      }
    >
      <MyOrdersView />
    </Suspense>
  );
}
