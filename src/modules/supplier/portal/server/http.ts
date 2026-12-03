import "server-only";
import type { ZodError } from "zod";
import { authErrorResponse } from "@/lib/auth";

export function jsonError(
  error: string,
  status: 400 | 401 | 403 | 404 | 409 | 422,
  fieldErrors?: Record<string, string[]>
): Response {
  return Response.json(fieldErrors === undefined ? { error } : { error, fieldErrors }, { status });
}

export function validationError(err: ZodError, status: 400 | 422 = 422): Response {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_";
    const list = fieldErrors[key] ?? [];
    list.push(issue.message);
    fieldErrors[key] = list;
  }
  return jsonError("VALIDATION_ERROR", status, fieldErrors);
}

export async function readJson(req: Request): Promise<{ ok: true; data: unknown } | { ok: false }> {
  try {
    return { ok: true, data: await req.json() };
  } catch {
    return { ok: false };
  }
}

export function handleRouteError(e: unknown, label: string): Response {
  const r = authErrorResponse(e);
  if (r !== null) return r;
  console.error(`[supplier-api] ${label} failed`, e instanceof Error ? e.message : "unknown");
  return Response.json({ error: "INTERNAL" }, { status: 500 });
}
