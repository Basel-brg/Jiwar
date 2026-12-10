import "server-only";
import type { NextResponse } from "next/server";
import { requireAuth, setSessionCookie } from "@/features/auth/server/session";
import { enforceRateLimit, MINUTE } from "@/lib/rate-limit";
import {
  handleRouteError,
  jsonOk,
  parseBody,
  parseParams,
  parseQuery,
} from "@/lib/http";
import {
  idParamSchema,
  legalDocumentInputSchema,
  listSuppliersQuerySchema,
  pickupConfirmSchema,
  poolStatusSchema,
  registerSupplierSchema,
  serviceCreateSchema,
  servicePatchSchema,
} from "../schemas";
import {
  advanceSupplierPoolStatus,
  confirmSupplierPickup,
  createSupplierService,
  listApprovedSuppliers,
  listPoolParticipants,
  listSupplierPools,
  listSupplierServices,
  registerSupplier,
  updateSupplierService,
  uploadSupplierDocument,
} from "./service";

export async function handleListPublicSuppliers(req: Request): Promise<NextResponse> {
  try {
    const query = parseQuery(req, listSuppliersQuerySchema, 400);
    const suppliers = await listApprovedSuppliers(query);
    return jsonOk({ suppliers });
  } catch (err: unknown) {
    return handleRouteError(err, "suppliers.list");
  }
}

export async function handleRegisterSupplier(req: Request): Promise<NextResponse> {
  try {
    enforceRateLimit(req, { bucket: "suppliers.register.ip", limit: 5, windowMs: 60 * MINUTE });
    const data = await parseBody(req, registerSupplierSchema, 422);
    const result = await registerSupplier(data);
    await setSessionCookie(result.userId);
    return jsonOk({ redirectTo: result.redirectTo }, 201);
  } catch (err: unknown) {
    return handleRouteError(err, "suppliers.register");
  }
}

export async function handleUploadDocument(req: Request): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "SUPPLIER" });
    const doc = await parseBody(req, legalDocumentInputSchema, 422);
    const document = await uploadSupplierDocument(
      session.supplierId,
      session.supplierStatus,
      doc
    );
    return jsonOk({ document }, 201);
  } catch (err: unknown) {
    return handleRouteError(err, "supplier.documents.post");
  }
}

export async function handleListServices(): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const services = await listSupplierServices(session.supplierId);
    return jsonOk({ services });
  } catch (err: unknown) {
    return handleRouteError(err, "supplier.services.list");
  }
}

export async function handleCreateService(req: Request): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const data = await parseBody(req, serviceCreateSchema, 422);
    const service = await createSupplierService(session.supplierId, data);
    return jsonOk({ service }, 201);
  } catch (err: unknown) {
    return handleRouteError(err, "supplier.services.create");
  }
}

export async function handleUpdateService(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const { id } = await parseParams(ctx.params, idParamSchema);
    const patch = await parseBody(req, servicePatchSchema, 422);
    const service = await updateSupplierService(id, session.supplierId, patch);
    return jsonOk({ service });
  } catch (err: unknown) {
    return handleRouteError(err, "supplier.services.patch");
  }
}

export async function handleListPools(): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const pools = await listSupplierPools(session.supplierId);
    return jsonOk({ pools });
  } catch (err: unknown) {
    return handleRouteError(err, "supplier.pools.list");
  }
}

export async function handleListPoolParticipants(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const { id } = await parseParams(ctx.params, idParamSchema);
    const participants = await listPoolParticipants(session.supplierId, id);
    return jsonOk({ participants });
  } catch (err: unknown) {
    return handleRouteError(err, "supplier.pools.participants");
  }
}

export async function handleAdvancePoolStatus(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    const { id } = await parseParams(ctx.params, idParamSchema);
    const { toStatus, note } = await parseBody(req, poolStatusSchema, 422);
    const updated = await advanceSupplierPoolStatus(id, session.supplierId, toStatus, note);
    return jsonOk(updated);
  } catch (err: unknown) {
    return handleRouteError(err, "supplier.pools.status");
  }
}

export async function handleConfirmPickup(req: Request): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "SUPPLIER", approvedOnly: true });
    enforceRateLimit(req, {
      bucket: "supplier.pickups.confirm",
      limit: 30,
      windowMs: 10 * MINUTE,
      extraKey: session.userId,
    });
    const { pickupCode } = await parseBody(req, pickupConfirmSchema, 422);
    const participation = await confirmSupplierPickup(session.supplierId, pickupCode);
    return jsonOk({ participation });
  } catch (err: unknown) {
    return handleRouteError(err, "supplier.pickups.confirm");
  }
}
