import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serviceCreateSchema } from "@/modules/supplier/portal/schemas";
import {
  listSupplierServices,
  serviceSelect,
  toServiceView,
} from "@/modules/supplier/portal/server/queries";
import { handleRouteError, jsonError, readJson, validationError } from "@/modules/supplier/portal/server/http";

export async function GET(): Promise<Response> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const services = await listSupplierServices(session.supplierId);
    return Response.json({ services });
  } catch (e) {
    return handleRouteError(e, "GET services");
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const body = await readJson(req);
    if (!body.ok) return jsonError("INVALID_JSON", 400);
    const parsed = serviceCreateSchema.safeParse(body.data);
    if (!parsed.success) return validationError(parsed.error);
    const d = parsed.data;
    const created = await prisma.supplierService.create({
      data: {
        supplierId: session.supplierId,
        title: d.title,
        description: d.description,
        category: d.category,
        unitLabel: d.unitLabel,
        imageUrl: d.imageUrl,
        basePriceCents: d.basePriceCents,
        maxUnits: d.maxUnits,
        isActive: d.isActive ?? true,
        tiers: { create: d.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents })) },
      },
      select: serviceSelect,
    });
    return Response.json({ service: toServiceView(created) }, { status: 201 });
  } catch (e) {
    return handleRouteError(e, "POST services");
  }
}
