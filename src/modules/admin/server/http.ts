import "server-only";
import { z } from "zod";
import { authErrorResponse } from "@/features/auth/server/session";

export function jsonError(
  status: number,
  error: string,
  fieldErrors?: Record<string, string[] | undefined>
): Response {
  return Response.json(fieldErrors === undefined ? { error } : { error, fieldErrors }, { status });
}

export type Parsed<T> = { ok: true; data: T } | { ok: false; response: Response };

export function parseWith<T>(schema: z.ZodType<T, z.ZodTypeDef, unknown>, input: unknown): Parsed<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    return {
      ok: false,
      response: jsonError(400, "VALIDATION_ERROR", result.error.flatten().fieldErrors),
    };
  }
  return { ok: true, data: result.data };
}

export async function parseBody<T>(req: Request, schema: z.ZodType<T, z.ZodTypeDef, unknown>): Promise<Parsed<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false, response: jsonError(400, "INVALID_JSON") };
  }
  return parseWith(schema, raw);
}

export function parseQuery<T>(req: Request, schema: z.ZodType<T, z.ZodTypeDef, unknown>): Parsed<T> {
  const entries: Record<string, string> = {};
  for (const [key, value] of new URL(req.url).searchParams.entries()) {
    entries[key] = value;
  }
  return parseWith(schema, entries);
}

/** Thrown inside transactions to abort with a mapped HTTP error. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string
  ) {
    super(code);
  }
}

export function handleError(scope: string, e: unknown): Response {
  const auth = authErrorResponse(e);
  if (auth !== null) return auth;
  if (e instanceof HttpError) return jsonError(e.status, e.code);
  console.error(`[admin:${scope}]`, e instanceof Error ? e.message : "unknown error");
  return jsonError(500, "INTERNAL");
}
