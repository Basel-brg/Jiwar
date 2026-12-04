import "server-only";
import type { NextResponse } from "next/server";
import {
  handleRouteError,
  jsonNoContent,
  jsonOk,
  parseBody,
} from "@/lib/http";
import { firebaseAuthSchema, loginSchema, registerUserSchema } from "../schemas";
import {
  authenticateWithFirebase,
  getAuthMe,
  loginWithEmailPassword,
  registerNeighbor,
} from "./service";
import { enforceRateLimit, MINUTE } from "@/lib/rate-limit";
import { requireAnyAuth, revokeCurrentSessionAndClearCookie, setSessionCookie } from "./session";

const LOGIN_WINDOW_MS = 15 * MINUTE;

export async function handleLogin(req: Request): Promise<NextResponse> {
  try {
    enforceRateLimit(req, {
      bucket: "auth.login.ip",
      limit: 30,
      windowMs: LOGIN_WINDOW_MS,
    });
    const input = await parseBody(req, loginSchema, 422);
    enforceRateLimit(req, {
      bucket: "auth.login.ip-email",
      limit: 10,
      windowMs: LOGIN_WINDOW_MS,
      extraKey: input.email,
    });
    // Per-account cap independent of IP (x-forwarded-for can be spoofed or rotated).
    enforceRateLimit(req, {
      bucket: "auth.login.email",
      limit: 20,
      windowMs: LOGIN_WINDOW_MS,
      extraKey: input.email,
      includeIp: false,
    });
    const result = await loginWithEmailPassword(input);
    await setSessionCookie(result.userId);
    return jsonOk({ role: result.role, redirectTo: result.redirectTo });
  } catch (err: unknown) {
    return handleRouteError(err, "auth.login");
  }
}

export async function handleLogout(): Promise<NextResponse> {
  try {
    await revokeCurrentSessionAndClearCookie();
    return jsonNoContent();
  } catch (err: unknown) {
    return handleRouteError(err, "auth.logout");
  }
}

export async function handleFirebaseSession(req: Request): Promise<NextResponse> {
  try {
    enforceRateLimit(req, {
      bucket: "auth.firebase.ip",
      limit: 20,
      windowMs: LOGIN_WINDOW_MS,
    });
    const input = await parseBody(req, firebaseAuthSchema, 422);
    const result = await authenticateWithFirebase(input);
    await setSessionCookie(result.userId);
    return jsonOk({ role: result.role, redirectTo: result.redirectTo });
  } catch (err: unknown) {
    return handleRouteError(err, "auth.firebase");
  }
}

export async function handleRegisterUser(req: Request): Promise<NextResponse> {
  try {
    enforceRateLimit(req, {
      bucket: "auth.register.ip",
      limit: 10,
      windowMs: 60 * MINUTE,
    });
    const input = await parseBody(req, registerUserSchema, 422);
    const result = await registerNeighbor(input);
    await setSessionCookie(result.userId);
    return jsonOk({ role: result.role, redirectTo: result.redirectTo }, 201);
  } catch (err: unknown) {
    return handleRouteError(err, "auth.register");
  }
}

export async function handleGetMe(): Promise<NextResponse> {
  try {
    const session = await requireAnyAuth();
    const me = await getAuthMe(session);
    return jsonOk(me);
  } catch (err: unknown) {
    return handleRouteError(err, "auth.me");
  }
}
