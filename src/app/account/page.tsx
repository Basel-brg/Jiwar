import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AccountView } from "@/modules/account/ui/AccountView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "حسابي",
  description: "عدّل بياناتك وكلمة المرور وتابع الجمعيات التي فتحتها في جِوار.",
};

export default async function AccountPage() {
  const session = await getSessionUser();
  if (session === null) {
    redirect("/login?redirect=/account");
  }
  // Suppliers and admins have their own portals; only neighbors see the account page.
  if (session.role === "SUPPLIER") {
    redirect("/supplier");
  }
  if (session.role === "ADMIN") {
    redirect("/admin");
  }
  return <AccountView />;
}
