import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { legalDocumentInputSchema } from "@/modules/supplier/schemas";
import { handleRouteError, jsonError, readJson, validationError } from "@/modules/supplier/portal/server/http";

export async function POST(req: Request): Promise<Response> {
  try {
    const session = await requireAuth({ role: "SUPPLIER" });
    if (session.supplierStatus !== "PENDING" && session.supplierStatus !== "REJECTED") {
      return jsonError("DOCUMENT_UPLOAD_NOT_ALLOWED", 409);
    }
    const body = await readJson(req);
    if (!body.ok) return jsonError("INVALID_JSON", 400);
    const parsed = legalDocumentInputSchema.safeParse(body.data);
    if (!parsed.success) return validationError(parsed.error);
    const d = parsed.data;

    const doc = await prisma.$transaction(async (tx) => {
      const created = await tx.legalDocument.create({
        data: {
          supplierId: session.supplierId,
          docType: d.docType,
          title: d.title,
          fileDataUrl: d.fileDataUrl,
          mimeType: d.mimeType,
          fileSizeBytes: d.fileSizeBytes,
        },
        select: { id: true, docType: true, title: true, fileSizeBytes: true, uploadedAt: true },
      });
      // A re-upload after rejection sends the application back to review.
      await tx.supplier.updateMany({
        where: { id: session.supplierId, verificationStatus: "REJECTED" },
        data: { verificationStatus: "PENDING", rejectionReason: null },
      });
      return created;
    });
    return Response.json(
      { document: { ...doc, uploadedAt: doc.uploadedAt.toISOString() } },
      { status: 201 }
    );
  } catch (e) {
    return handleRouteError(e, "POST documents");
  }
}
