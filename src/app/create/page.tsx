import { Suspense } from "react";
import type { Metadata } from "next";
import {
  CreatePoolFlow,
  CreatePoolFlowSkeleton,
} from "@/modules/pools/ui/CreatePoolFlow";

export const metadata: Metadata = {
  title: "افتح جمعية جديدة لحيك",
  description:
    "افتح حملة شراء جماعي جديدة لحيك باختيار عرض مورّد موثّق قانونياً مع فحص تلقائي لمنع تكرار الجمعيات في نفس الحي.",
};

export default function CreatePoolPage() {
  return (
    <Suspense fallback={<CreatePoolFlowSkeleton />}>
      <CreatePoolFlow />
    </Suspense>
  );
}
