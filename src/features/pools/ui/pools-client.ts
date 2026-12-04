import { z } from "zod";
import { ApiClientError, apiGet, apiPost } from "@/lib/api-client";
import type { PoolSummaryCardContract } from "@/types/contracts";
import {
  CheckDuplicateQuerySchema,
  CreatePoolInputSchema,
  DuplicateCheckResponseSchema,
  HomeFilterQuerySchema,
  PoolDetailResponseSchema,
  PoolSummaryResponseSchema,
  toPoolDetailView,
  type CreatePoolInput,
  type CreatePoolResult,
  type DuplicatePoolCheckResult,
  type PoolDetailViewContract,
} from "../schemas";

const DEFAULT_DUPLICATE_MESSAGE =
  "يوجد جمعية مفتوحة حالياً في حيك ولا يزال متاحاً الانضمام إليها!";

const PoolsListEnvelopeSchema = z.object({
  pools: z.array(PoolSummaryResponseSchema),
});

const PoolDetailEnvelopeSchema = z.object({
  pool: PoolDetailResponseSchema,
});

const CreatePoolEnvelopeSchema = z.object({
  pool: PoolSummaryResponseSchema,
});

export async function fetchPublicPools(filters?: {
  city?: string;
  neighborhood?: string;
  category?: string;
  q?: string;
}): Promise<PoolSummaryCardContract[]> {
  const validatedFilters = HomeFilterQuerySchema.parse({
    city: filters?.city,
    neighborhood: filters?.neighborhood,
    category: filters?.category,
    q: filters?.q,
  });

  const params = new URLSearchParams();
  if (
    validatedFilters.city !== undefined &&
    validatedFilters.city.length > 0 &&
    validatedFilters.city !== "الكل"
  ) {
    params.set("city", validatedFilters.city);
  }
  if (
    validatedFilters.neighborhood !== undefined &&
    validatedFilters.neighborhood.length > 0
  ) {
    params.set("neighborhood", validatedFilters.neighborhood);
  }
  if (
    validatedFilters.category !== undefined &&
    validatedFilters.category.length > 0 &&
    validatedFilters.category !== "ALL"
  ) {
    params.set("category", validatedFilters.category);
  }
  if (validatedFilters.q !== undefined && validatedFilters.q.length > 0) {
    params.set("q", validatedFilters.q);
  }

  const qs = params.toString();
  const url = qs.length > 0 ? `/api/v1/pools?${qs}` : "/api/v1/pools";
  const data = await apiGet(url, PoolsListEnvelopeSchema, { cache: "no-store" });
  return data.pools;
}

export async function fetchPoolDetailBySlug(
  slug: string
): Promise<PoolDetailViewContract | null> {
  const cleanSlug = slug.trim();
  if (cleanSlug.length === 0) {
    return null;
  }

  try {
    const data = await apiGet(
      `/api/v1/pools/${encodeURIComponent(cleanSlug)}`,
      PoolDetailEnvelopeSchema,
      { cache: "no-store" }
    );
    return toPoolDetailView(data.pool);
  } catch (err: unknown) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function checkNeighborhoodDuplicatePool(rawQuery: {
  city: string;
  neighborhood: string;
  serviceId: string;
}): Promise<DuplicatePoolCheckResult> {
  const noConflict: DuplicatePoolCheckResult = {
    hasConflict: false,
    conflictType: null,
    message: null,
    existingPool: null,
  };
  const parsedQuery = CheckDuplicateQuerySchema.safeParse(rawQuery);
  if (!parsedQuery.success) {
    return noConflict;
  }

  const params = new URLSearchParams({
    city: parsedQuery.data.city,
    neighborhood: parsedQuery.data.neighborhood,
    serviceId: parsedQuery.data.serviceId,
  });

  const data = await apiGet(
    `/api/v1/pools/duplicates?${params.toString()}`,
    DuplicateCheckResponseSchema,
    { cache: "no-store" }
  );

  if (!data.hasConflict || data.conflictType === null || data.existingPool === null) {
    return noConflict;
  }
  return {
    hasConflict: true,
    conflictType: data.conflictType,
    message: data.message,
    existingPool: data.existingPool,
  };
}

export async function submitCreatePool(
  rawInput: CreatePoolInput
): Promise<CreatePoolResult> {
  const parsedInput = CreatePoolInputSchema.parse(rawInput);

  try {
    const data = await apiPost(
      "/api/v1/pools",
      parsedInput,
      CreatePoolEnvelopeSchema
    );
    return { ok: true, pool: data.pool };
  } catch (err: unknown) {
    if (err instanceof ApiClientError && err.status === 409 && err.existingPool !== undefined) {
      if (err.code === "ACTIVE_POOL_IN_NEIGHBORHOOD") {
        return {
          ok: false,
          reason: "DUPLICATE_NEIGHBORHOOD_POOL",
          conflictType: "SAME_SERVICE",
          message: err.message.length > 0 ? err.message : DEFAULT_DUPLICATE_MESSAGE,
          existingPool: err.existingPool,
        };
      }
      if (err.code === "SAME_CATEGORY_POOL_IN_NEIGHBORHOOD") {
        return {
          ok: false,
          reason: "DUPLICATE_NEIGHBORHOOD_POOL",
          conflictType: "SAME_CATEGORY",
          message: err.message.length > 0 ? err.message : DEFAULT_DUPLICATE_MESSAGE,
          existingPool: err.existingPool,
        };
      }
    }
    throw err;
  }
}
