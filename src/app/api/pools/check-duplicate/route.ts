import { NextResponse } from "next/server";
import { z } from "zod";
import {
  handleRouteError,
  queryToObject,
  validationError,
} from "@/modules/pools/server/http";
import { checkDuplicatePool } from "@/modules/pools/server/queries";

export const dynamic = "force-dynamic";

const querySchema = z
  .object({
    serviceId: z.string().trim().min(1).max(64),
    city: z.string().trim().min(2).max(60),
    neighborhood: z.string().trim().min(2).max(60),
  })
  .strict();

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const parsed = querySchema.safeParse(queryToObject(req.url));
    if (!parsed.success) return validationError(400, parsed.error);
    return NextResponse.json(await checkDuplicatePool(parsed.data));
  } catch (err: unknown) {
    return handleRouteError(err);
  }
}
