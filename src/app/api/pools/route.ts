import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAnyAuth } from "@/lib/auth";
import {
  handleRouteError,
  queryToObject,
  readJsonBody,
  validationError,
} from "@/modules/pools/server/http";
import { createPoolFromService, listPools } from "@/modules/pools/server/queries";

export const dynamic = "force-dynamic";

const listQuerySchema = z
  .object({
    city: z.string().trim().max(60).optional(),
    neighborhood: z.string().trim().max(60).optional(),
    category: z.enum(["SOLAR", "FUEL", "GROCERIES", "UNIVERSITY"]).optional(),
    status: z.enum(["OPEN", "LOCKED", "SHIPPING", "DELIVERED"]).default("OPEN"),
    q: z.string().trim().max(80).optional(),
  })
  .strict();

const createBodySchema = z
  .object({
    serviceId: z.string().trim().min(1).max(64),
    city: z.string().trim().min(2).max(60),
    neighborhood: z.string().trim().min(2).max(60),
    pickupPoint: z.string().trim().min(3).max(120),
    expiresInHours: z.number().int().min(12).max(336).default(72),
    confirmDistinctService: z.boolean().default(false),
  })
  .strict();

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const parsed = listQuerySchema.safeParse(queryToObject(req.url));
    if (!parsed.success) return validationError(400, parsed.error);
    const pools = await listPools(parsed.data);
    return NextResponse.json({ pools });
  } catch (err: unknown) {
    return handleRouteError(err);
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const session = await requireAnyAuth();
    const parsed = createBodySchema.safeParse(await readJsonBody(req));
    if (!parsed.success) return validationError(422, parsed.error);
    const pool = await createPoolFromService({ ...parsed.data, creatorId: session.userId });
    return NextResponse.json({ pool }, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json(
        { error: "يجب تسجيل الدخول أو إنشاء حساب أولاً لفتح جمعية جديدة", code: "UNAUTHENTICATED" },
        { status: err.status }
      );
    }
    return handleRouteError(err);
  }
}
