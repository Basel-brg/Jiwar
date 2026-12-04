import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import type { z } from "zod";
import type {
  ApiErrorBodyContract,
  ApiErrorResponseContract,
  PoolSummaryCardContract,
} from "@/types/contracts";

export interface ApiErrorExtra {
  details?: unknown;
  existingPool?: PoolSummaryCardContract;
  correlationId?: string;
  headers?: HeadersInit;
}

/** Thrown inside controllers, services, or transactions to abort with a mapped HTTP error. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly extra: ApiErrorExtra | undefined;

  constructor(status: number, code: string, message: string, extra?: ApiErrorExtra) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export function jsonOk<T>(data: T, init?: number | ResponseInit): NextResponse<T> {
  if (typeof init === "number") {
    return NextResponse.json(data, { status: init });
  }
  return NextResponse.json(data, init);
}

export function jsonNoContent(init?: ResponseInit): NextResponse {
  return new NextResponse(null, { status: 204, ...init });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  extra?: ApiErrorExtra
): NextResponse<ApiErrorResponseContract> {
  const error: ApiErrorBodyContract = { code, message };
  if (extra?.correlationId !== undefined) error.correlationId = extra.correlationId;
  if (extra?.details !== undefined) error.details = extra.details;
  if (extra?.existingPool !== undefined) error.existingPool = extra.existingPool;
  return NextResponse.json({ error }, { status, headers: extra?.headers });
}

export function zodFieldErrors(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_";
    const list = fieldErrors[key] ?? [];
    list.push(issue.message);
    fieldErrors[key] = list;
  }
  return fieldErrors;
}

export function validationError(
  error: z.ZodError,
  status: 400 | 422 = 422,
  message = "البيانات المدخلة غير صالحة، يرجى مراجعة الحقول",
  headers?: HeadersInit
): NextResponse<ApiErrorResponseContract> {
  return jsonError(status, "VALIDATION_ERROR", message, {
    details: zodFieldErrors(error),
    headers,
  });
}

export function isPrismaCode(err: unknown, code: string): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}

/** Maps any thrown value to the unified error envelope. Never leaks stacks or internal payloads. */
export function handleRouteError(
  err: unknown,
  scope?: string,
  headers?: HeadersInit
): NextResponse<ApiErrorResponseContract> {
  if (err instanceof ApiError) {
    // Merge caller headers with the error's own headers (e.g. Retry-After on 429).
    const mergedHeaders = new Headers(headers);
    new Headers(err.extra?.headers).forEach((value, key) => mergedHeaders.set(key, value));
    return jsonError(err.status, err.code, err.message, {
      ...err.extra,
      headers: mergedHeaders,
    });
  }
  if (isPrismaCode(err, "P2034")) {
    return jsonError(
      409,
      "CONCURRENT_UPDATE",
      "حدث تعارض لحظي مع عملية أخرى، يرجى إعادة المحاولة",
      { details: { retryable: true }, headers }
    );
  }
  const correlationId = randomUUID();
  const name = err instanceof Error ? err.name : "UnknownError";
  const label = scope !== undefined ? `api-error:${scope}` : "api-error";
  console.error(`[${label}] ${correlationId} ${name}`);
  return jsonError(
    500,
    "INTERNAL_ERROR",
    "حدث خطأ غير متوقع، يرجى المحاولة لاحقاً",
    { correlationId, headers }
  );
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "صيغة الطلب غير صالحة");
  }
}

export function queryToObject(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of new URL(url).searchParams.entries()) {
    const trimmed = value.trim();
    if (trimmed.length > 0) out[key] = trimmed;
  }
  return out;
}

export async function parseBody<T>(
  req: Request,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  status: 400 | 422 = 422
): Promise<T> {
  const raw = await readJson(req);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      status,
      "VALIDATION_ERROR",
      "البيانات المدخلة غير صالحة، يرجى مراجعة الحقول",
      { details: zodFieldErrors(parsed.error) }
    );
  }
  return parsed.data;
}

export function parseQuery<T>(
  req: Request,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  status: 400 | 422 = 400
): T {
  const parsed = schema.safeParse(queryToObject(req.url));
  if (!parsed.success) {
    throw new ApiError(
      status,
      "VALIDATION_ERROR",
      "معاملات البحث غير صالحة",
      { details: zodFieldErrors(parsed.error) }
    );
  }
  return parsed.data;
}

export async function parseParams<T>(
  paramsPromise: Promise<unknown>,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>
): Promise<T> {
  const parsed = schema.safeParse(await paramsPromise);
  if (!parsed.success) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "معرف الطلب غير صالح",
      { details: zodFieldErrors(parsed.error) }
    );
  }
  return parsed.data;
}
