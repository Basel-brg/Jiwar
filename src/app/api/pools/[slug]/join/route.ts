import { NextResponse } from "next/server";
import { z } from "zod";
import { joinPool } from "@/modules/participation/server/join-pool";
import {
  handleRouteError,
  readJsonBody,
  validationError,
} from "@/modules/pools/server/http";

export const dynamic = "force-dynamic";

const paramsSchema = z.object({ slug: z.string().trim().min(1).max(120) }).strict();

const joinBodySchema = z
  .object({
    neighborName: z.string().trim().min(2).max(60),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]+/g, ""))
      .pipe(z.string().regex(/^09\d{8}$/, "رقم الهاتف يجب أن يكون سورياً بصيغة 09XXXXXXXX")),
    units: z.number().int().min(1).max(20),
  })
  .strict();

export async function POST(
  req: Request,
  ctx: { params: Promise<{ slug: string }> }
): Promise<NextResponse> {
  try {
    const params = paramsSchema.safeParse(await ctx.params);
    if (!params.success) return validationError(400, params.error);
    const body = joinBodySchema.safeParse(await readJsonBody(req));
    if (!body.success) return validationError(422, body.error);
    const result = await joinPool(params.data.slug, body.data);
    return NextResponse.json(result, { status: 201 });
  } catch (err: unknown) {
    return handleRouteError(err);
  }
}
