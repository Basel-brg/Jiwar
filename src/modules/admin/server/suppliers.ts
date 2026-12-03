import "server-only";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/modules/admin/server/http";
import type {
  SupplierDetail,
  SupplierListItem,
  SupplierStatusValue,
} from "@/modules/admin/types";

export async function listSuppliers(
  status: SupplierStatusValue | "ALL" | undefined
): Promise<SupplierListItem[]> {
  const rows = await prisma.supplier.findMany({
    where: status === undefined || status === "ALL" ? {} : { verificationStatus: status },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      companyName: true,
      contactName: true,
      phone: true,
      citiesCovered: true,
      verificationStatus: true,
      rejectionReason: true,
      createdAt: true,
      user: { select: { email: true } },
      _count: { select: { documents: true } },
    },
  });
  const items = rows.map(
    (r): SupplierListItem => ({
      id: r.id,
      companyName: r.companyName,
      contactName: r.contactName,
      phone: r.phone,
      email: r.user.email,
      citiesCovered: r.citiesCovered,
      verificationStatus: r.verificationStatus,
      rejectionReason: r.rejectionReason,
      createdAt: r.createdAt.toISOString(),
      documentsCount: r._count.documents,
    })
  );
  // PENDING first, then newest.
  return [...items].sort((a, b) => {
    const pa = a.verificationStatus === "PENDING" ? 0 : 1;
    const pb = b.verificationStatus === "PENDING" ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function getSupplierDetail(id: string): Promise<SupplierDetail | null> {
  const r = await prisma.supplier.findUnique({
    where: { id },
    select: {
      id: true,
      companyName: true,
      contactName: true,
      phone: true,
      bio: true,
      citiesCovered: true,
      verificationStatus: true,
      rejectionReason: true,
      verifiedAt: true,
      createdAt: true,
      user: { select: { email: true } },
      documents: {
        orderBy: { uploadedAt: "desc" },
        select: {
          id: true,
          docType: true,
          title: true,
          mimeType: true,
          fileSizeBytes: true,
          uploadedAt: true,
          fileDataUrl: true,
        },
      },
    },
  });
  if (r === null) return null;
  return {
    id: r.id,
    companyName: r.companyName,
    contactName: r.contactName,
    phone: r.phone,
    email: r.user.email,
    bio: r.bio,
    citiesCovered: r.citiesCovered,
    verificationStatus: r.verificationStatus,
    rejectionReason: r.rejectionReason,
    verifiedAt: r.verifiedAt === null ? null : r.verifiedAt.toISOString(),
    createdAt: r.createdAt.toISOString(),
    documentsCount: r.documents.length,
    documents: r.documents.map((d) => ({
      id: d.id,
      docType: d.docType,
      title: d.title,
      mimeType: d.mimeType,
      fileSizeBytes: d.fileSizeBytes,
      uploadedAt: d.uploadedAt.toISOString(),
      fileDataUrl: d.fileDataUrl,
    })),
  };
}

type Action = "APPROVE" | "REJECT" | "SUSPEND" | "REINSTATE";

const TRANSITIONS: Record<Action, { from: readonly SupplierStatusValue[]; to: SupplierStatusValue }> = {
  APPROVE: { from: ["PENDING", "REJECTED"], to: "APPROVED" },
  REJECT: { from: ["PENDING", "APPROVED"], to: "REJECTED" },
  SUSPEND: { from: ["APPROVED"], to: "SUSPENDED" },
  REINSTATE: { from: ["SUSPENDED"], to: "APPROVED" },
};

export async function applyVerification(
  id: string,
  action: Action,
  reason: string | undefined
): Promise<SupplierStatusValue> {
  const rule = TRANSITIONS[action];
  return prisma.$transaction(async (tx) => {
    const current = await tx.supplier.findUnique({
      where: { id },
      select: { verificationStatus: true },
    });
    if (current === null) throw new HttpError(404, "NOT_FOUND");
    if (!rule.from.includes(current.verificationStatus)) {
      throw new HttpError(409, "INVALID_TRANSITION");
    }
    const approving = rule.to === "APPROVED";
    await tx.supplier.update({
      where: { id },
      data: {
        verificationStatus: rule.to,
        verifiedAt: approving ? new Date() : undefined,
        rejectionReason: approving ? null : reason === undefined || reason.length === 0 ? null : reason,
      },
      select: { id: true },
    });
    return rule.to;
  });
}
