import "server-only";
import type { NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/features/auth/server/session";
import { enforceRateLimit, MINUTE } from "@/lib/rate-limit";
import {
  ApiError,
  handleRouteError,
  jsonOk,
  parseBody,
  parseParams,
  parseQuery,
} from "@/lib/http";
import {
  checkDuplicateQuerySchema,
  createPoolBodySchema,
  listPoolsQuerySchema,
  poolSlugParamsSchema,
} from "../schemas";
import {
  checkDuplicatePool,
  createPoolFromService,
  getPoolDetailBySlug,
  listPools,
} from "./service";

export async function handleListPools(req: Request): Promise<NextResponse> {
  try {
    const query = parseQuery(req, listPoolsQuerySchema, 400);
    const pools = await listPools(query);
    return jsonOk({ pools });
  } catch (err: unknown) {
    return handleRouteError(err, "pools.list");
  }
}

export async function handleCreatePool(req: Request): Promise<NextResponse> {
  try {
    enforceRateLimit(req, { bucket: "pools.create.ip", limit: 20, windowMs: 60 * MINUTE });
    const session = await requireAuth({ role: "USER" });
    enforceRateLimit(req, {
      bucket: "pools.create.user",
      limit: 5,
      windowMs: 60 * MINUTE,
      extraKey: session.userId,
    });
    const input = await parseBody(req, createPoolBodySchema, 422);
    const pool = await createPoolFromService({ ...input, creatorId: session.userId });
    return jsonOk({ pool }, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError && err.code === "UNAUTHENTICATED") {
      return handleRouteError(
        new ApiError(
          err.status,
          "UNAUTHENTICATED",
          "يجب تسجيل الدخول أو إنشاء حساب أولاً لفتح جمعية جديدة"
        ),
        "pools.create"
      );
    }
    if (err instanceof AuthError && err.code === "FORBIDDEN_ROLE") {
      return handleRouteError(
        new ApiError(
          err.status,
          "FORBIDDEN_ROLE",
          "فتح الجمعيات متاح لحسابات الجيران فقط"
        ),
        "pools.create"
      );
    }
    return handleRouteError(err, "pools.create");
  }
}

export async function handleCheckDuplicatePool(req: Request): Promise<NextResponse> {
  try {
    enforceRateLimit(req, { bucket: "pools.duplicates.ip", limit: 60, windowMs: MINUTE });
    const query = parseQuery(req, checkDuplicateQuerySchema, 400);
    return jsonOk(await checkDuplicatePool(query));
  } catch (err: unknown) {
    return handleRouteError(err, "pools.duplicates");
  }
}

export async function handleGetPoolBySlug(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> }
): Promise<NextResponse> {
  try {
    const params = await parseParams(ctx.params, poolSlugParamsSchema);
    const pool = await getPoolDetailBySlug(params.slug);
    if (pool === null) {
      throw new ApiError(404, "POOL_NOT_FOUND", "هذه الجمعية غير موجودة");
    }
    return jsonOk({ pool });
  } catch (err: unknown) {
    return handleRouteError(err, "pools.detail");
  }
}
