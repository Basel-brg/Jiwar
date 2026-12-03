import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { listApprovedSuppliers } from "@/modules/suppliers/server/list-suppliers";

export const dynamic = "force-dynamic";

const QuerySchema = z
  .object({
    city: z.string().trim().max(80).optional(),
    category: z.enum(["SOLAR", "FUEL", "GROCERIES", "UNIVERSITY"]).optional(),
  })
  .strict();

function errorResponse(
  status: number,
  code: string,
  message: string,
  correlationId?: string
): NextResponse {
  return NextResponse.json(
    { error: { code, message, ...(correlationId !== undefined ? { correlationId } : {}) } },
    { status }
  );
}

export async function GET(req: Request): Promise<NextResponse> {
  const params = new URL(req.url).searchParams;
  const raw: Record<string, string> = {};
  for (const [key, value] of params.entries()) {
    raw[key] = value;
  }
  const parsed = QuerySchema.safeParse(raw);
  if (!parsed.success) {
    return errorResponse(400, "VALIDATION_ERROR", "معاملات البحث غير صالحة");
  }

  try {
    const suppliers = await listApprovedSuppliers({
      city: parsed.data.city,
      category: parsed.data.category,
    });
    return NextResponse.json({ suppliers });
  } catch (error) {
    const correlationId = randomUUID();
    console.error(
      `[api/suppliers] ${correlationId} ${error instanceof Error ? error.name : "UnknownError"}`
    );
    return errorResponse(500, "INTERNAL_ERROR", "حدث خطأ غير متوقع، حاول مجدداً", correlationId);
  }
}
