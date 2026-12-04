import "server-only";
import type { NextResponse } from "next/server";
import { requireAnyAuth, setSessionCookie } from "@/features/auth/server/session";
import { enforceRateLimit, MINUTE } from "@/lib/rate-limit";
import {
  handleRouteError,
  jsonNoContent,
  jsonOk,
  parseBody,
} from "@/lib/http";
import { changePasswordSchema, updateProfileSchema } from "../schemas";
import {
  changeAccountPassword,
  getAccountOverview,
  updateAccountProfile,
} from "./service";

export async function handleGetAccount(): Promise<NextResponse> {
  try {
    const session = await requireAnyAuth();
    const overview = await getAccountOverview(session.userId);
    return jsonOk(overview);
  } catch (err: unknown) {
    return handleRouteError(err, "account.get");
  }
}

export async function handleUpdateProfile(req: Request): Promise<NextResponse> {
  try {
    const session = await requireAnyAuth();
    const input = await parseBody(req, updateProfileSchema, 422);
    const updated = await updateAccountProfile(session.userId, input);
    return jsonOk(updated);
  } catch (err: unknown) {
    return handleRouteError(err, "account.patch");
  }
}

export async function handleChangePassword(req: Request): Promise<NextResponse> {
  try {
    const session = await requireAnyAuth();
    enforceRateLimit(req, {
      bucket: "account.password.user",
      limit: 5,
      windowMs: 15 * MINUTE,
      extraKey: session.userId,
    });
    const input = await parseBody(req, changePasswordSchema, 422);
    await changeAccountPassword(session.userId, input);
    // Old tokens were revoked by the sessionVersion bump; re-issue one for the current browser.
    await setSessionCookie(session.userId);
    return jsonNoContent();
  } catch (err: unknown) {
    return handleRouteError(err, "account.password");
  }
}
