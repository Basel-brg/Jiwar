import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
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
  const session = await getSessionUser();
  if (session === null) {
    redirect("/login?redirect=/create");
  }

  return (
    <Suspense fallback={<CreatePoolFlowSkeleton />}>
      <CreatePoolFlow />
    </Suspense>
  );
}
