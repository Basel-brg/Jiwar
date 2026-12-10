import type { Metadata } from "next";
import { SuppliersDirectory } from "@/features/suppliers/ui/directory/SuppliersDirectory";

export const metadata: Metadata = {
  title: "المورّدون الموثّقون وعروض الجملة",
  description:
    "تصفح قائمة المورّدين الموثّقين قانونياً لدى جِوار واستعرض شرائح أسعار الجملة لفتح جمعية جديدة في حيك.",
};

export default function SuppliersPage() {
  return <SuppliersDirectory />;
}
