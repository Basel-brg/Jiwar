import { apiGet, apiPatch, apiPost } from "@/lib/api-client";
import {
  documentUploadResponseSchema,
  participantsResponseSchema,
  pickupResponseSchema,
  poolsResponseSchema,
  poolStatusUpdateResponseSchema,
  registerSupplierResponseSchema,
  serviceResponseSchema,
  servicesResponseSchema,
  SuppliersListResponseSchema,
  type LegalDocumentInput,
  type ParticipantView,
  type PoolView,
  type ServiceView,
  type VerifiedSupplierView,
} from "../schemas";

export async function fetchVerifiedSuppliers(): Promise<VerifiedSupplierView[]> {
  const data = await apiGet("/api/v1/suppliers", SuppliersListResponseSchema, {
    cache: "no-store",
  });

  // The public endpoint only returns APPROVED suppliers (CLAUDE.md Rule 1).
  return data.suppliers.map((s) => ({
    id: s.id,
    companyName: s.companyName,
    bio: s.bio,
    citiesCovered: s.citiesCovered,
    verificationStatus: "APPROVED",
    verifiedAt: s.verifiedAt,
    verifiedDocsSummary: "سجل تجاري ورخصة مزاولة مفحوصة من إدارة جِوار",
    services: s.services.map((srv) => ({
      id: srv.id,
      supplierId: srv.supplierId,
      supplierName: s.companyName,
      citiesCovered: s.citiesCovered,
      title: srv.title,
      description: srv.description,
      category: srv.category,
      unitLabel: srv.unitLabel,
      imageUrl: srv.imageUrl,
      basePriceCents: srv.basePriceCents,
      maxUnits: srv.maxUnits,
      tiers: srv.tiers,
    })),
  }));
}

export async function registerSupplierAccount(
  payload: unknown
): Promise<{ redirectTo: string }> {
  return apiPost("/api/v1/suppliers", payload, registerSupplierResponseSchema);
}

export async function uploadSupplierDocument(
  doc: LegalDocumentInput | { docType: string; title: string; fileDataUrl: string; mimeType: string; fileSizeBytes: number }
): Promise<{ document: { id: string } }> {
  return apiPost("/api/v1/supplier/documents", doc, documentUploadResponseSchema);
}

export async function fetchSupplierServices(): Promise<ServiceView[]> {
  const res = await apiGet("/api/v1/supplier/services", servicesResponseSchema, {
    cache: "no-store",
  });
  return res.services;
}

export async function createSupplierServiceRequest(body: unknown): Promise<ServiceView> {
  const res = await apiPost("/api/v1/supplier/services", body, serviceResponseSchema, {
    cache: "no-store",
  });
  return res.service;
}

export async function updateSupplierServiceRequest(
  id: string,
  body: unknown
): Promise<ServiceView> {
  const res = await apiPatch(
    `/api/v1/supplier/services/${encodeURIComponent(id)}`,
    body,
    serviceResponseSchema,
    { cache: "no-store" }
  );
  return res.service;
}

export async function fetchSupplierPools(): Promise<PoolView[]> {
  const res = await apiGet("/api/v1/supplier/pools", poolsResponseSchema, {
    cache: "no-store",
  });
  return res.pools;
}

export async function fetchSupplierPoolParticipants(
  poolId: string
): Promise<ParticipantView[]> {
  const res = await apiGet(
    `/api/v1/supplier/pools/${encodeURIComponent(poolId)}/participants`,
    participantsResponseSchema,
    { cache: "no-store" }
  );
  return res.participants;
}

export async function confirmSupplierPickupRequest(pickupCode: string) {
  return apiPost(
    "/api/v1/supplier/pickup-confirmations",
    { pickupCode },
    pickupResponseSchema,
    { cache: "no-store" }
  );
}

export async function advanceSupplierPoolStatusRequest(
  poolId: string,
  body: { toStatus: "SHIPPING" | "DELIVERED"; note?: string }
) {
  return apiPatch(
    `/api/v1/supplier/pools/${encodeURIComponent(poolId)}/status`,
    body,
    poolStatusUpdateResponseSchema,
    { cache: "no-store" }
  );
}

export function formatSupplierDate(iso: string): string {
  return new Intl.DateTimeFormat("ar-SY-u-nu-latn", { dateStyle: "medium" }).format(
    new Date(iso)
  );
}
