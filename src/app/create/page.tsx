import { Suspense } from "react";
import type { Metadata } from "next";
import { requirePageAnyAuth } from "@/features/auth/server/guards";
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
  await requirePageAnyAuth("/create");

  return (
    <Suspense fallback={<CreatePoolFlowSkeleton />}>
      <CreatePoolFlow />
    </Suspense>
  );
}
