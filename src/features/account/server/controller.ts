import "server-only";
import type { NextResponse } from "next/server";
import { requireAnyAuth } from "@/features/auth/server/session";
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
    const input = await parseBody(req, changePasswordSchema, 422);
    await changeAccountPassword(session.userId, input);
    return jsonNoContent();
  } catch (err: unknown) {
    return handleRouteError(err, "account.password");
  }
}
