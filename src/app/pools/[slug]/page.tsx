import type { Metadata } from "next";
import { PoolDetailView } from "@/modules/pools/ui/PoolDetailView";
import { getPoolDetailBySlug } from "@/modules/pools/server/queries";

interface PoolPageProps {
  params: Promise<{ slug: string }>;
}

const FALLBACK_METADATA: Metadata = {
  title: "تفاصيل جمعية الحي وتخفيض السعر الجماعي",
  description:
    "تابع عدد الجيران المنضمين وانضم لحملة الحي بسعر الجملة واحصل على كود استلامك الخاص.",
};

const METADATA_TIMEOUT_MS = 2500;

export async function generateMetadata({
  params,
}: PoolPageProps): Promise<Metadata> {
  const { slug } = await params;

  // Metadata must never block or crash the page: bounded DB read, generic fallback.
  try {
    const pool = await Promise.race([
      getPoolDetailBySlug(slug),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), METADATA_TIMEOUT_MS)),
    ]);
    if (pool === null) return FALLBACK_METADATA;
    return {
      title: `${pool.title} · ${pool.city} - ${pool.neighborhood}`,
      description: pool.description,
    };
  } catch {
    return FALLBACK_METADATA;
  }
}

export default async function PoolDetailPage({ params }: PoolPageProps) {
  const { slug } = await params;
  return <PoolDetailView slug={slug} />;
}
