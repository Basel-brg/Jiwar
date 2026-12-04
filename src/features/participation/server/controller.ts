import "server-only";
import type { NextResponse } from "next/server";
import { AuthError, requireAnyAuth } from "@/features/auth/server/session";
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
    const session = await requireAnyAuth();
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
