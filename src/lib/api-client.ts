import { z } from "zod";
import type {
  ApiErrorBodyContract,
  PoolSummaryCardContract,
} from "@/types/contracts";

const DEFAULT_TIMEOUT_MS = 12000;

const PriceTierSchema = z.object({
  id: z.string(),
  minUnits: z.number(),
  priceCents: z.number(),
});

const ComputedPricingSummarySchema = z.object({
  basePriceCents: z.number(),
  activePriceCents: z.number(),
  lowestTierPriceCents: z.number(),
  discountPercent: z.number(),
  totalNeighborhoodSavedCents: z.number(),
  activeTierIndex: z.number(),
  nextTier: z
    .object({
      minUnits: z.number(),
      priceCents: z.number(),
      unitsRemaining: z.number(),
    })
    .nullable(),
});

const PoolSummaryCardSchema: z.ZodType<PoolSummaryCardContract> = z.object({
  id: z.string(),
  slug: z.string(),
  serviceId: z.string().optional(),
  title: z.string(),
  description: z.string(),
  category: z.enum(["SOLAR", "FUEL", "GROCERIES", "UNIVERSITY"]),
  unitLabel: z.string(),
  city: z.string(),
  neighborhood: z.string(),
  pickupPoint: z.string(),
  supplierId: z.string(),
  supplierName: z.string(),
  supplierVerified: z.boolean(),
  imageUrl: z.string(),
  basePriceCents: z.number(),
  maxUnits: z.number(),
  claimedUnits: z.number(),
  status: z.enum(["OPEN", "LOCKED", "SHIPPING", "DELIVERED", "EXPIRED"]),
  expiresAt: z.string(),
  tiers: z.array(PriceTierSchema),
  pricing: ComputedPricingSummarySchema,
});

const ApiErrorBodySchema: z.ZodType<ApiErrorBodyContract> = z.object({
  code: z.string(),
  message: z.string(),
  correlationId: z.string().optional(),
  details: z.unknown().optional(),
  existingPool: PoolSummaryCardSchema.optional(),
});

const ApiErrorEnvelopeSchema = z.object({
  error: ApiErrorBodySchema,
});

export interface ApiRequestInit extends RequestInit {
  timeoutMs?: number;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly correlationId?: string;
  readonly details?: unknown;
  readonly existingPool?: PoolSummaryCardContract;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    correlationId?: string;
    details?: unknown;
    existingPool?: PoolSummaryCardContract;
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.status = params.status;
    this.code = params.code;
    this.correlationId = params.correlationId;
    this.details = params.details;
    this.existingPool = params.existingPool;
  }
}

export function getApiFieldErrors(err: unknown): Record<string, string[]> {
  if (!(err instanceof ApiClientError)) return {};
  const details = err.details;
  if (typeof details !== "object" || details === null || Array.isArray(details)) {
    return {};
  }
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(details)) {
    if (Array.isArray(value)) {
      const msgs = value.filter((v): v is string => typeof v === "string");
      if (msgs.length > 0) out[key] = msgs;
    }
  }
  return out;
}

export function getApiErrorMessage(err: unknown, fallback = "حدث خطأ غير متوقع، حاول مجدداً"): string {
  if (err instanceof ApiClientError && err.message.trim().length > 0) {
    return err.message;
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}

function parseJsonSafely(text: string): unknown {
  if (text.trim().length === 0) {
    return undefined;
  }
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function extractApiError(
  status: number,
  statusText: string,
  rawBody: unknown
): ApiClientError {
  const envelopeParsed = ApiErrorEnvelopeSchema.safeParse(rawBody);
  if (envelopeParsed.success) {
    const err = envelopeParsed.data.error;
    return new ApiClientError({
      status,
      code: err.code,
      message: err.message,
      correlationId: err.correlationId,
      details: err.details,
      existingPool: err.existingPool,
    });
  }

  const directParsed = ApiErrorBodySchema.safeParse(rawBody);
  if (directParsed.success) {
    const err = directParsed.data;
    return new ApiClientError({
      status,
      code: err.code,
      message: err.message,
      correlationId: err.correlationId,
      details: err.details,
      existingPool: err.existingPool,
    });
  }

  return new ApiClientError({
    status,
    code: `HTTP_${status}`,
    message: statusText || "حدث خطأ غير متوقع أثناء الاتصال بالخادم",
  });
}

function serializeRequestBody(body: unknown): {
  body: BodyInit | undefined;
  isJson: boolean;
} {
  if (body === undefined) {
    return { body: undefined, isJson: false };
  }
  if (
    typeof body === "string" ||
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof Blob ||
    body instanceof ArrayBuffer
  ) {
    return { body, isJson: false };
  }
  return { body: JSON.stringify(body), isJson: true };
}

async function requestJson<T>(
  path: string,
  parse: (raw: unknown) => T,
  init?: ApiRequestInit
): Promise<T> {
  const timeoutMs = init?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  let timedOut = false;

  const externalSignal = init?.signal;
  const onExternalAbort = (): void => {
    controller.abort();
  };

  if (externalSignal !== undefined && externalSignal !== null) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timeoutHandle = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const headers = new Headers(init?.headers);
    if (!headers.has("Accept")) {
      headers.set("Accept", "application/json");
    }

    const res = await fetch(path, {
      ...init,
      headers,
      signal: controller.signal,
    });

    const text = await res.text();
    const rawJson = parseJsonSafely(text);

    if (!res.ok) {
      throw extractApiError(res.status, res.statusText, rawJson);
    }

    return parse(rawJson);
  } catch (err: unknown) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (timedOut) {
      throw new ApiClientError({
        status: 408,
        code: "REQUEST_TIMEOUT",
        message: "انتهت مهلة الاتصال بالخادم، يرجى المحاولة مجدداً",
      });
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiClientError({
        status: 499,
        code: "REQUEST_ABORTED",
        message: "تم إلغاء الطلب",
      });
    }
    throw new ApiClientError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "تعذر الاتصال بالخادم، تحقق من اتصال الشبكة",
    });
  } finally {
    clearTimeout(timeoutHandle);
    if (externalSignal !== undefined && externalSignal !== null) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function requestApiJson(
  path: string,
  init?: ApiRequestInit
): Promise<unknown> {
  return requestJson(path, (raw) => raw, init);
}

export async function fetchWithSchema<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<T> {
  return requestJson(
    path,
    (raw) => {
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        throw new ApiClientError({
          status: 502,
          code: "INVALID_RESPONSE_SHAPE",
          message: "استجابة غير صالحة من الخادم",
          details: parsed.error.flatten(),
        });
      }
      return parsed.data;
    },
    init
  );
}

function buildBodyInit(
  method: "POST" | "PUT" | "PATCH",
  body: unknown,
  init?: ApiRequestInit
): ApiRequestInit {
  const serialized = serializeRequestBody(body);
  const headers = new Headers(init?.headers);
  if (serialized.isJson && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return {
    ...init,
    method,
    headers,
    body: serialized.body,
  };
}

export function apiGet<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<T> {
  return fetchWithSchema(path, schema, { ...init, method: "GET" });
}

export function apiPost<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<T> {
  return fetchWithSchema(path, schema, buildBodyInit("POST", body, init));
}

export function apiPut<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<T> {
  return fetchWithSchema(path, schema, buildBodyInit("PUT", body, init));
}

export function apiPatch<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<T> {
  return fetchWithSchema(path, schema, buildBodyInit("PATCH", body, init));
}

export function apiDelete<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<T> {
  return fetchWithSchema(path, schema, { ...init, method: "DELETE" });
}

export async function apiRequestVoid(
  path: string,
  options?: {
    method?: "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    init?: ApiRequestInit;
  }
): Promise<void> {
  const method = options?.method ?? "POST";
  if (method === "DELETE") {
    await requestJson(path, () => undefined, { ...options?.init, method: "DELETE" });
    return;
  }
  await requestJson(path, () => undefined, buildBodyInit(method, options?.body, options?.init));
}
