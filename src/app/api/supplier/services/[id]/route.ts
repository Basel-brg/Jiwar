import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serviceFullSchema, servicePatchSchema } from "@/modules/supplier/portal/schemas";
import { serviceSelect, toServiceView } from "@/modules/supplier/portal/server/queries";
import { handleRouteError, jsonError, readJson, validationError } from "@/modules/supplier/portal/server/http";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, ctx: Ctx): Promise<Response> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const { id } = await ctx.params;
    const body = await readJson(req);
    if (!body.ok) return jsonError("INVALID_JSON", 400);
    const parsed = servicePatchSchema.safeParse(body.data);
    if (!parsed.success) return validationError(parsed.error);
    const patch = parsed.data;

    const existing = await prisma.supplierService.findFirst({
      where: { id, supplierId: session.supplierId },
      select: serviceSelect,
    });
    if (existing === null) return jsonError("NOT_FOUND", 404);

    // Validate the merged final state so cross-field rules (tiers vs base price) always hold.
    const merged = serviceFullSchema.safeParse({
      title: patch.title ?? existing.title,
      description: patch.description ?? existing.description,
      category: patch.category ?? existing.category,
      unitLabel: patch.unitLabel ?? existing.unitLabel,
      imageUrl: patch.imageUrl ?? existing.imageUrl,
      basePriceCents: patch.basePriceCents ?? existing.basePriceCents,
      maxUnits: patch.maxUnits ?? existing.maxUnits,
      isActive: patch.isActive ?? existing.isActive,
      tiers: patch.tiers ?? existing.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents })),
    });
    if (!merged.success) return validationError(merged.error);
    const f = merged.data;

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.supplierService.updateMany({
        where: { id, supplierId: session.supplierId },
        data: {
          title: f.title,
          description: f.description,
          category: f.category,
          unitLabel: f.unitLabel,
          imageUrl: f.imageUrl,
          basePriceCents: f.basePriceCents,
          maxUnits: f.maxUnits,
          isActive: f.isActive,
        },
      });
      if (res.count === 0) return null;
      if (patch.tiers !== undefined) {
        await tx.servicePriceTier.deleteMany({ where: { serviceId: id, service: { supplierId: session.supplierId } } });
        await tx.servicePriceTier.createMany({
          data: f.tiers.map((t) => ({ serviceId: id, minUnits: t.minUnits, priceCents: t.priceCents })),
        });
      }
      return tx.supplierService.findFirst({
        where: { id, supplierId: session.supplierId },
        select: serviceSelect,
      });
    });
    if (updated === null) return jsonError("NOT_FOUND", 404);
    return Response.json({ service: toServiceView(updated) });
  } catch (e) {
    return handleRouteError(e, "PATCH service");
  }
}
