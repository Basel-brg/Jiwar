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
}

/** Thrown inside server modules / transactions to abort with a mapped HTTP error. */
export class ApiRouteError extends Error {
  readonly status: number;
  readonly code: string;
  readonly extra: ApiErrorExtra | undefined;

  constructor(status: number, code: string, message: string, extra?: ApiErrorExtra) {
    super(message);
    this.name = "ApiRouteError";
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export function apiError(
  status: number,
  code: string,
  message: string,
  extra?: ApiErrorExtra
): NextResponse<ApiErrorResponseContract> {
  const error: ApiErrorBodyContract = { code, message };
  if (extra?.correlationId !== undefined) error.correlationId = extra.correlationId;
  if (extra?.details !== undefined) error.details = extra.details;
  if (extra?.existingPool !== undefined) error.existingPool = extra.existingPool;
  return NextResponse.json({ error }, { status });
}

export function validationError(
  status: 400 | 422,
  error: z.ZodError
): NextResponse<ApiErrorResponseContract> {
  return apiError(status, "VALIDATION_ERROR", "البيانات المدخلة غير صالحة، يرجى مراجعة الحقول", {
    details: error.flatten().fieldErrors,
  });
}

export function isPrismaCode(err: unknown, code: string): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}

/** Maps any thrown value to the standard error envelope. Never leaks stacks or payloads. */
export function handleRouteError(err: unknown): NextResponse<ApiErrorResponseContract> {
  if (err instanceof ApiRouteError) {
    return apiError(err.status, err.code, err.message, err.extra);
  }
  if (isPrismaCode(err, "P2034")) {
    return apiError(409, "CONCURRENT_UPDATE", "حدث تعارض لحظي مع عملية أخرى، يرجى إعادة المحاولة", {
      details: { retryable: true },
    });
  }
  const correlationId = randomUUID();
  const name = err instanceof Error ? err.name : "UnknownError";
  console.error(`[api-error] ${correlationId} ${name}`);
  return apiError(500, "INTERNAL_ERROR", "حدث خطأ غير متوقع، يرجى المحاولة لاحقاً", {
    correlationId,
  });
}

export async function readJsonBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiRouteError(400, "INVALID_JSON", "صيغة الطلب غير صالحة");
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
