import "server-only";
import { prisma } from "@/lib/prisma";
import { normalizeArabicToken } from "@/lib/location";
import type {
  PoolCategory,
  PublicSupplierContract,
  PublicSupplierServiceContract,
} from "@/types/contracts";

export interface ListSuppliersFilter {
  city?: string;
  category?: PoolCategory;
}

export async function listApprovedSuppliers(
  filter: ListSuppliersFilter
): Promise<PublicSupplierContract[]> {
  const rows = await prisma.supplier.findMany({
    where: {
      verificationStatus: "APPROVED",
      services: {
        some: {
          isActive: true,
          ...(filter.category !== undefined ? { category: filter.category } : {}),
        },
      },
    },
    orderBy: { verifiedAt: "desc" },
    select: {
      id: true,
      companyName: true,
      bio: true,
      citiesCovered: true,
      verifiedAt: true,
      services: {
        where: {
          isActive: true,
          ...(filter.category !== undefined ? { category: filter.category } : {}),
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          supplierId: true,
          title: true,
          description: true,
          category: true,
          unitLabel: true,
          imageUrl: true,
          basePriceCents: true,
          maxUnits: true,
          tiers: {
            orderBy: { minUnits: "asc" },
            select: { id: true, minUnits: true, priceCents: true },
          },
        },
      },
    },
  });

  const wantedCity =
    filter.city !== undefined ? normalizeArabicToken(filter.city) : "";

  const filtered =
    wantedCity.length > 0
      ? rows.filter((row) =>
          row.citiesCovered.some((c) => normalizeArabicToken(c) === wantedCity)
        )
      : rows;

  return filtered.map((row) => ({
    id: row.id,
    companyName: row.companyName,
    bio: row.bio,
    citiesCovered: row.citiesCovered,
    verifiedAt: row.verifiedAt !== null ? row.verifiedAt.toISOString() : null,
    services: row.services.map((s): PublicSupplierServiceContract => {
      const lastTier = s.tiers[s.tiers.length - 1];
      return {
        id: s.id,
        supplierId: s.supplierId,
        title: s.title,
        description: s.description,
        category: s.category,
        unitLabel: s.unitLabel,
        imageUrl: s.imageUrl,
        basePriceCents: s.basePriceCents,
        maxUnits: s.maxUnits,
        lowestTierPriceCents:
          lastTier !== undefined
            ? Math.min(s.basePriceCents, lastTier.priceCents)
            : s.basePriceCents,
        tiers: s.tiers,
      };
    }),
  }));
}
