import type { Metadata } from "next";
import { requirePageRole } from "@/features/auth/server/guards";
import { AccountView } from "@/features/account/ui/AccountView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "حسابي",
  description: "عدّل بياناتك وكلمة المرور وتابع الجمعيات التي فتحتها في جِوار.",
};

export default async function AccountPage() {
  await requirePageRole("USER", "/account");
  return <AccountView />;
}
