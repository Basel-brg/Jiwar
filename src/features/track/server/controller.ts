import "server-only";
import type { NextResponse } from "next/server";
import { ApiError, handleRouteError, jsonOk } from "@/lib/http";
import { enforceRateLimit, MINUTE } from "@/lib/rate-limit";
import { trackParamsSchema } from "../schemas";
import { lookupTrackByPickupCode } from "./service";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function handleTrackByCode(
  req: Request,
  ctx: { params: Promise<{ code: string }> }
): Promise<NextResponse> {
  try {
    enforceRateLimit(req, { bucket: "track.lookup.ip", limit: 30, windowMs: MINUTE });
    const parsed = trackParamsSchema.safeParse(await ctx.params);
    if (!parsed.success) {
      throw new ApiError(400, "INVALID_PICKUP_CODE", "رمز الاستلام غير صالح");
    }
    const result = await lookupTrackByPickupCode(parsed.data.code);
    return jsonOk(result, { headers: NO_STORE });
  } catch (err: unknown) {
    return handleRouteError(err, "track.lookup", NO_STORE);
  }
}
