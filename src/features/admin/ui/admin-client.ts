import type { z } from "zod";
import {
  ApiClientError,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  apiRequestVoid,
  getApiErrorMessage,
  getApiFieldErrors,
  type ApiRequestInit,
} from "@/lib/api-client";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; fieldErrors: Record<string, string[]> };

function toFailure(err: unknown): ApiResult<never> {
  if (err instanceof ApiClientError) {
    return {
      ok: false,
      status: err.status,
      error: getApiErrorMessage(err),
      fieldErrors: getApiFieldErrors(err),
    };
  }
  return {
    ok: false,
    status: 0,
    error: getApiErrorMessage(err),
    fieldErrors: {},
  };
}

async function wrapResult<T>(fn: () => Promise<T>): Promise<ApiResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err: unknown) {
    return toFailure(err);
  }
}

export function adminGet<T>(
  url: string,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<ApiResult<T>> {
  return wrapResult(() => apiGet(url, schema, { cache: "no-store", ...init }));
}

export function adminPost<T>(
  url: string,
  body: unknown,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<ApiResult<T>> {
  return wrapResult(() => apiPost(url, body, schema, { cache: "no-store", ...init }));
}

export function adminPatch<T>(
  url: string,
  body: unknown,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<ApiResult<T>> {
  return wrapResult(() => apiPatch(url, body, schema, { cache: "no-store", ...init }));
}

export function adminPut<T>(
  url: string,
  body: unknown,
  schema: z.ZodType<T>,
  init?: ApiRequestInit
): Promise<ApiResult<T>> {
  return wrapResult(() => apiPut(url, body, schema, { cache: "no-store", ...init }));
}

export function adminDelete(url: string, init?: ApiRequestInit): Promise<ApiResult<null>> {
  return wrapResult(async () => {
    await apiRequestVoid(url, { method: "DELETE", init: { cache: "no-store", ...init } });
    return null;
  });
}

export function firstFieldError(r: {
  error: string;
  fieldErrors: Record<string, string[]>;
}): string {
  for (const msgs of Object.values(r.fieldErrors)) {
    const first = msgs[0];
    if (first !== undefined) return first;
  }
  return r.error;
}
