import type { z } from "zod";
import { apiErrorSchema, ERROR_MESSAGES } from "../schemas";

export class ApiRequestError extends Error {
  constructor(
    public readonly code: string,
    public readonly fieldErrors: Record<string, string[]>,
    public readonly status: number
  ) {
    super(ERROR_MESSAGES[code] ?? ERROR_MESSAGES.INTERNAL ?? "خطأ");
  }
}

/** fetch + `!res.ok` check + runtime validation of the response payload. */
export async function apiRequest<S extends z.ZodTypeAny>(
  url: string,
  schema: S,
  init?: { method?: "GET" | "POST" | "PATCH"; body?: unknown }
): Promise<z.infer<S>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    throw new ApiRequestError("NETWORK", {}, 0);
  }
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) {
    const err = apiErrorSchema.safeParse(payload);
    if (err.success) throw new ApiRequestError(err.data.error, err.data.fieldErrors ?? {}, res.status);
    throw new ApiRequestError("INTERNAL", {}, res.status);
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new ApiRequestError("INTERNAL", {}, res.status);
  return parsed.data;
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiRequestError) {
    if (e.code === "NETWORK") return "تعذّر الاتصال بالخادم، تحقق من الشبكة.";
    return e.message;
  }
  return ERROR_MESSAGES.INTERNAL ?? "خطأ";
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("ar-SY-u-nu-latn", { dateStyle: "medium" }).format(new Date(iso));
}
