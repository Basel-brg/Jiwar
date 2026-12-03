import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidPickupCode, normalizePickupCode } from "@/lib/pickup-code";
import { lookupTrackByPickupCode } from "@/modules/track/server/lookup-track";

export const dynamic = "force-dynamic";

const ParamsSchema = z.object({ code: z.string().trim().min(1).max(32) }).strict();

const NO_STORE = { "Cache-Control": "no-store" } as const;

function errorResponse(
  status: number,
  code: string,
  message: string,
  correlationId?: string
): NextResponse {
  return NextResponse.json(
    { error: { code, message, ...(correlationId !== undefined ? { correlationId } : {}) } },
    { status, headers: NO_STORE }
  );
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ code: string }> }
): Promise<NextResponse> {
  const parsed = ParamsSchema.safeParse(await ctx.params);
  if (!parsed.success) {
    return errorResponse(400, "INVALID_PICKUP_CODE", "رمز الاستلام غير صالح");
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(parsed.data.code);
  } catch {
    return errorResponse(400, "INVALID_PICKUP_CODE", "رمز الاستلام غير صالح");
  }

  const code = normalizePickupCode(decoded);
  if (!isValidPickupCode(code)) {
    return errorResponse(400, "INVALID_PICKUP_CODE", "رمز الاستلام غير صالح، الصيغة الصحيحة JW-1234");
  }

  try {
    const result = await lookupTrackByPickupCode(code);
    if (result === null) {
      return errorResponse(404, "PICKUP_CODE_NOT_FOUND", "لم نجد طلباً بهذا الرمز");
    }
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (error) {
    const correlationId = randomUUID();
    console.error(
      `[api/track] ${correlationId} ${error instanceof Error ? error.name : "UnknownError"}`
    );
    return errorResponse(500, "INTERNAL_ERROR", "حدث خطأ غير متوقع، حاول مجدداً", correlationId);
  }
}
