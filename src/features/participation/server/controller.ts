import "server-only";
import type { NextResponse } from "next/server";
import { AuthError, requireAnyAuth, requireAuth } from "@/features/auth/server/session";
import { enforceRateLimit, MINUTE } from "@/lib/rate-limit";
import {
  ApiError,
  handleRouteError,
  jsonOk,
  parseBody,
  parseParams,
} from "@/lib/http";
import { joinPoolBodySchema, joinPoolParamsSchema } from "../schemas";
import { getMyOrders, joinPool } from "./service";

export async function handleJoinPool(
  req: Request,
  ctx: { params: Promise<{ slug: string }> }
): Promise<NextResponse> {
  try {
    enforceRateLimit(req, { bucket: "pools.join.ip", limit: 30, windowMs: 10 * MINUTE });
    const session = await requireAuth({ role: "USER" });
    enforceRateLimit(req, {
      bucket: "pools.join.user",
      limit: 10,
      windowMs: 10 * MINUTE,
      extraKey: session.userId,
    });
    const params = await parseParams(ctx.params, joinPoolParamsSchema);
    const body = await parseBody(req, joinPoolBodySchema, 422);
    const result = await joinPool(params.slug, { ...body, userId: session.userId });
    return jsonOk(result, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError && err.code === "UNAUTHENTICATED") {
      return handleRouteError(
        new ApiError(
          err.status,
          "UNAUTHENTICATED",
          "يجب تسجيل الدخول أو إنشاء حساب أولاً للانضمام إلى الجمعية"
        ),
        "participation.join"
      );
    }
    if (err instanceof AuthError && err.code === "FORBIDDEN_ROLE") {
      return handleRouteError(
        new ApiError(
          err.status,
          "FORBIDDEN_ROLE",
          "الانضمام إلى الجمعيات متاح لحسابات الجيران فقط"
        ),
        "participation.join"
      );
    }
    return handleRouteError(err, "participation.join");
  }
}

export async function handleGetMyOrders(): Promise<NextResponse> {
  try {
    const session = await requireAnyAuth();
    const orders = await getMyOrders(session);
    return jsonOk(orders);
  } catch (err: unknown) {
    return handleRouteError(err, "participation.myOrders");
  }
}
