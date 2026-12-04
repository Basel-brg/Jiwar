import "server-only";
import type { NextResponse } from "next/server";
import { requireAuth } from "@/features/auth/server/session";
import { enforceRateLimit, MINUTE } from "@/lib/rate-limit";
import {
  handleRouteError,
  jsonNoContent,
  jsonOk,
  parseBody,
  parseParams,
  parseQuery,
} from "@/lib/http";
import {
  adminIdParamSchema,
  confirmPickupBodySchema,
  createPoolBodySchema,
  pickupLookupQuerySchema,
  poolListQuerySchema,
  servicesQuerySchema,
  statusBodySchema,
  supplierListQuerySchema,
  tiersBodySchema,
  updatePoolBodySchema,
  verificationBodySchema,
} from "../schemas";
import {
  applyVerification,
  cancelParticipation,
  changePoolStatus,
  confirmPickup,
  createPool,
  deletePool,
  getPoolDetail,
  getSupplierDetail,
  listActiveServices,
  listParticipants,
  listPools,
  listSuppliers,
  lookupPickup,
  replaceTiers,
  updatePool,
} from "./service";

type IdCtx = { params: Promise<{ id: string }> };

export async function handleListSuppliers(req: Request): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const q = parseQuery(req, supplierListQuerySchema, 400);
    const suppliers = await listSuppliers(q.status);
    return jsonOk({ suppliers });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.suppliers.list");
  }
}

export async function handleGetSupplierDetail(_req: Request, ctx: IdCtx): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await parseParams(ctx.params, adminIdParamSchema);
    const supplier = await getSupplierDetail(id);
    return jsonOk({ supplier });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.suppliers.detail");
  }
}

export async function handleVerifySupplier(req: Request, ctx: IdCtx): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await parseParams(ctx.params, adminIdParamSchema);
    const body = await parseBody(req, verificationBodySchema, 400);
    const verificationStatus = await applyVerification(id, body.action, body.reason);
    return jsonOk({ id, verificationStatus });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.suppliers.verification");
  }
}

export async function handleListPools(req: Request): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const q = parseQuery(req, poolListQuerySchema, 400);
    const pools = await listPools(q);
    return jsonOk({ pools });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pools.list");
  }
}

export async function handleCreatePool(req: Request): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const body = await parseBody(req, createPoolBodySchema, 400);
    const pool = await createPool(body);
    return jsonOk({ pool }, 201);
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pools.create");
  }
}

export async function handleGetPoolDetail(_req: Request, ctx: IdCtx): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await parseParams(ctx.params, adminIdParamSchema);
    const pool = await getPoolDetail(id);
    return jsonOk({ pool });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pools.detail");
  }
}

export async function handleUpdatePool(req: Request, ctx: IdCtx): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await parseParams(ctx.params, adminIdParamSchema);
    const body = await parseBody(req, updatePoolBodySchema, 400);
    const pool = await updatePool(id, body);
    return jsonOk({ pool });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pools.update");
  }
}

export async function handleDeletePool(_req: Request, ctx: IdCtx): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await parseParams(ctx.params, adminIdParamSchema);
    await deletePool(id);
    return jsonNoContent();
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pools.delete");
  }
}

export async function handleGetPoolParticipants(
  _req: Request,
  ctx: IdCtx
): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await parseParams(ctx.params, adminIdParamSchema);
    const participants = await listParticipants(id);
    return jsonOk({ participants });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pools.participants");
  }
}

export async function handleChangePoolStatus(req: Request, ctx: IdCtx): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await parseParams(ctx.params, adminIdParamSchema);
    const body = await parseBody(req, statusBodySchema, 400);
    await changePoolStatus(id, body.toStatus, body.note);
    return jsonOk({ id, status: body.toStatus });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pools.status");
  }
}

export async function handleReplacePoolTiers(req: Request, ctx: IdCtx): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await parseParams(ctx.params, adminIdParamSchema);
    const body = await parseBody(req, tiersBodySchema, 400);
    await replaceTiers(id, body.tiers);
    return jsonOk({ tiers: body.tiers });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pools.tiers");
  }
}

export async function handleListServices(req: Request): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    parseQuery(req, servicesQuerySchema, 400);
    const services = await listActiveServices();
    return jsonOk({ services });
  } catch (err: unknown) {
    return handleRouteError(err, "admin.services.list");
  }
}

export async function handleLookupPickup(req: Request): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "ADMIN" });
    enforceRateLimit(req, {
      bucket: "admin.pickups.lookup",
      limit: 60,
      windowMs: 10 * MINUTE,
      extraKey: session.userId,
    });
    const q = parseQuery(req, pickupLookupQuerySchema, 400);
    const result = await lookupPickup(q.code);
    return jsonOk(result);
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pickups.lookup");
  }
}

export async function handleConfirmPickup(req: Request): Promise<NextResponse> {
  try {
    const session = await requireAuth({ role: "ADMIN" });
    enforceRateLimit(req, {
      bucket: "admin.pickups.confirm",
      limit: 60,
      windowMs: 10 * MINUTE,
      extraKey: session.userId,
    });
    const body = await parseBody(req, confirmPickupBodySchema, 400);
    const result = await confirmPickup(body.pickupCode);
    return jsonOk(result);
  } catch (err: unknown) {
    return handleRouteError(err, "admin.pickups.confirm");
  }
}

export async function handleCancelParticipation(_req: Request, ctx: IdCtx): Promise<NextResponse> {
  try {
    await requireAuth({ role: "ADMIN" });
    const { id } = await parseParams(ctx.params, adminIdParamSchema);
    await cancelParticipation(id);
    return jsonNoContent();
  } catch (err: unknown) {
    return handleRouteError(err, "admin.participations.cancel");
  }
}
