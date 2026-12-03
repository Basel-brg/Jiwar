import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ApiRouteError,
  handleRouteError,
  validationError,
} from "@/modules/pools/server/http";
import { getPoolDetailBySlug } from "@/modules/pools/server/queries";

export const dynamic = "force-dynamic";

const paramsSchema = z.object({ slug: z.string().trim().min(1).max(120) }).strict();

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> }
): Promise<NextResponse> {
  try {
    const parsed = paramsSchema.safeParse(await ctx.params);
    if (!parsed.success) return validationError(400, parsed.error);
    const pool = await getPoolDetailBySlug(parsed.data.slug);
    if (pool === null) {
      throw new ApiRouteError(404, "POOL_NOT_FOUND", "هذه الجمعية غير موجودة");
    }
    return NextResponse.json({ pool });
  } catch (err: unknown) {
    return handleRouteError(err);
  }
}
