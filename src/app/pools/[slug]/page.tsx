import type { Metadata } from "next";
import { getSessionUser } from "@/features/auth/server/session";
import { PoolDetailView } from "@/features/pools/ui/PoolDetailView";
import { getPoolDetailBySlug } from "@/features/pools/server/service";

export const dynamic = "force-dynamic";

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
  const [{ slug }, session] = await Promise.all([params, getSessionUser()]);
  return (
    <PoolDetailView
      slug={slug}
      viewer={{
        isAuthenticated: session !== null,
        role: session?.role ?? null,
        displayName: session?.displayName ?? null,
        phone: session?.phone ?? null,
      }}
    />
  );
}
