import { Suspense } from "react";
import type { Metadata } from "next";
import { requirePageAnyAuth, roleHome } from "@/features/auth/server/guards";
import { NeighborOnlyNotice } from "@/components/ui";
import {
  CreatePoolFlow,
  CreatePoolFlowSkeleton,
} from "@/features/pools/ui/CreatePoolFlow";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "افتح جمعية جديدة لحيك",
  description:
    "افتح حملة شراء جماعي جديدة لحيك باختيار عرض مورّد موثّق قانونياً مع فحص تلقائي لمنع تكرار الجمعيات في نفس الحي.",
};

export default async function CreatePoolPage() {
  const session = await requirePageAnyAuth("/create");

  if (session.role !== "USER") {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-16">
        <NeighborOnlyNotice
          title="فتح الجمعيات متاح لحسابات الجيران فقط"
          body="حسابات الموردين والإدارة لا يمكنها فتح جمعيات الأحياء. استخدم لوحة حسابك لإدارة العروض والجمعيات، أو سجّل بحساب جار لفتح جمعية."
          homeHref={roleHome(session.role)}
          homeLabel="العودة إلى لوحتي"
        />
      </div>
    );
  }

  return (
    <Suspense fallback={<CreatePoolFlowSkeleton />}>
      <CreatePoolFlow />
    </Suspense>
  );
}
