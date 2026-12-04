import { ApiClientError, apiGet, apiPost, apiRequestVoid } from "@/lib/api-client";
import {
  authMeResponseSchema,
  authSessionResponseSchema,
  type AuthMeUser,
} from "../schemas";

export async function fetchAuthMe(): Promise<AuthMeUser | null> {
  try {
    return await apiGet("/api/v1/auth/me", authMeResponseSchema, {
      cache: "no-store",
    });
  } catch (err: unknown) {
    if (err instanceof ApiClientError && err.status === 401) {
      return null;
    }
    return null;
  }
}

export async function loginWithPasswordApi(payload: {
  email: string;
  password: string;
  redirect?: string;
}) {
  return apiPost("/api/v1/auth/sessions", payload, authSessionResponseSchema);
}

export async function registerUserApi(payload: {
  displayName: string;
  email: string;
  phone: string;
  password: string;
  redirect?: string;
}) {
  return apiPost("/api/v1/users", payload, authSessionResponseSchema);
}

export async function exchangeFirebaseTokenApi(payload: {
  idToken: string;
  displayName?: string;
  phone?: string;
  redirect?: string;
}) {
  return apiPost("/api/v1/auth/firebase-sessions", payload, authSessionResponseSchema);
}

export async function logoutSessionApi(): Promise<void> {
  await apiRequestVoid("/api/v1/auth/sessions", { method: "DELETE" });
}
