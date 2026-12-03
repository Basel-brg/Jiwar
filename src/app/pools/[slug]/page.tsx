import type { Metadata } from "next";
import { PoolDetailView } from "@/modules/pools/ui/PoolDetailView";
import { PROTOTYPE_POOLS } from "@/modules/pools/data/prototype-pools";

interface PoolPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PoolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const matched = PROTOTYPE_POOLS.find((p) => p.slug === slug);

  if (matched !== undefined) {
    return {
      title: `${matched.title} · ${matched.city} - ${matched.neighborhood}`,
      description: matched.description,
    };
  }

  return {
    title: "تفاصيل جمعية الحي وتخفيض السعر الجماعي",
    description:
      "تابع عدد الجيران المنضمين وانضم لحملة الحي بسعر الجملة واحصل على كود استلامك الخاص.",
  };
}

export default async function PoolDetailPage({ params }: PoolPageProps) {
  const { slug } = await params;
  return <PoolDetailView slug={slug} />;
}
