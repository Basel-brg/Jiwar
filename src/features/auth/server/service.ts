import "server-only";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";
import { ApiError } from "@/lib/http";
import type { FirebaseAuthInput, LoginInput, RegisterUserInput } from "../schemas";
import { resolvePostAuthRedirect } from "./guard-logic";
import {
  createFirebaseUserWithIdentityTransaction,
  createNeighborUser,
  findAccountUserByEmailWithPassword,
  findAccountUserIdByEmail,
  findAuthIdentityWithUser,
  findSupplierCompanyName,
} from "./repository";
import { hashPassword, verifyPassword, type SessionUser } from "./session";

let dummyHashPromise: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword("jiwar-dummy-password-for-timing");
  return dummyHashPromise;
}

export async function loginWithEmailPassword(input: LoginInput): Promise<{
  userId: string;
  role: "USER" | "SUPPLIER" | "ADMIN";
  redirectTo: string;
}> {
  const user = await findAccountUserByEmailWithPassword(input.email);

  // Always run a password verification (against a dummy hash when the user is missing or has
  // no password) and return one generic error, so responses never reveal whether an email exists
  // or is bound to a Google/Firebase identity.
  const hash = user?.passwordHash ?? (await getDummyHash());
  const ok = await verifyPassword(hash, input.password);
  if (user === null || user.passwordHash === null || !ok) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "البريد الإلكتروني أو كلمة المرور غير صحيحة. إذا كنت سجّلت عبر Google فاستخدم زر Google للدخول."
    );
  }

  return {
    userId: user.id,
    role: user.role,
    redirectTo: resolvePostAuthRedirect(user.role, input.redirect),
  };
}

export async function registerNeighbor(input: RegisterUserInput): Promise<{
  userId: string;
  role: "USER" | "SUPPLIER" | "ADMIN";
  redirectTo: string;
}> {
  const existing = await findAccountUserIdByEmail(input.email);
  if (existing !== null) {
    throw new ApiError(
      409,
      "EMAIL_TAKEN",
      "هذا البريد الإلكتروني مسجّل مسبقاً. سجّل الدخول بدلاً من ذلك."
    );
  }

  const passwordHash = await hashPassword(input.password);
  const created = await createNeighborUser({
    email: input.email,
    passwordHash,
    displayName: input.displayName,
    phone: input.phone,
  });

  return {
    userId: created.id,
    role: created.role,
    redirectTo: resolvePostAuthRedirect(created.role, input.redirect),
  };
}

export async function authenticateWithFirebase(input: FirebaseAuthInput): Promise<{
  userId: string;
  role: "USER" | "SUPPLIER" | "ADMIN";
  redirectTo: string;
}> {
  let decoded;
  try {
    const adminAuth = getFirebaseAdminAuth();
    decoded = await adminAuth.verifyIdToken(input.idToken);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("ID token") || message.includes("auth/")) {
      throw new ApiError(
        401,
        "INVALID_FIREBASE_TOKEN",
        "انتهت صلاحية جلسة Firebase أو الرمز غير صالح. أعد المحاولة."
      );
    }
    throw err;
  }

  const email = typeof decoded.email === "string" ? decoded.email.trim().toLowerCase() : null;
  if (email === null || email.length === 0) {
    throw new ApiError(
      422,
      "FIREBASE_EMAIL_MISSING",
      "حساب المصادقة لا يحتوي على بريد إلكتروني صالح"
    );
  }

  const signInProvider =
    typeof decoded.firebase?.sign_in_provider === "string"
      ? decoded.firebase.sign_in_provider
      : "firebase";
  const providerKey = `firebase:${signInProvider}`;
  const externalSubject = decoded.uid;

  // Bind strictly by (provider, externalSubject) — never auto-merge by email alone.
  const existingIdentity = await findAuthIdentityWithUser(providerKey, externalSubject);

  let userId: string;
  let role: "USER" | "SUPPLIER" | "ADMIN";

  if (existingIdentity !== null) {
    userId = existingIdentity.user.id;
    role = existingIdentity.user.role;
  } else {
    if (decoded.email_verified !== true) {
      throw new ApiError(
        403,
        "EMAIL_NOT_VERIFIED",
        "لم يتم التحقق من بريدك الإلكتروني بعد. فعّل بريدك في حساب Google/Firebase ثم أعد المحاولة."
      );
    }
    const emailOwner = await findAccountUserIdByEmail(email);
    if (emailOwner !== null) {
      throw new ApiError(
        409,
        "EMAIL_ACCOUNT_CONFLICT",
        "يوجد حساب مسجّل مسبقاً بهذا البريد الإلكتروني بطريقة دخول أخرى. يرجى تسجيل الدخول بالبريد وكلمة المرور."
      );
    }

    const tokenName = typeof decoded.name === "string" ? decoded.name.trim() : "";
    const resolvedName =
      input.displayName ??
      (tokenName.length >= 2 ? tokenName.slice(0, 60) : email.split("@")[0] ?? email);

    const created = await createFirebaseUserWithIdentityTransaction({
      email,
      displayName: resolvedName,
      phone: input.phone ?? null,
      provider: providerKey,
      externalSubject,
    });
    userId = created.id;
    role = created.role;
  }

  return {
    userId,
    role,
    redirectTo: resolvePostAuthRedirect(role, input.redirect),
  };
}

export async function getAuthMe(session: SessionUser) {
  if (session.role !== "SUPPLIER") {
    return {
      userId: session.userId,
      email: session.email,
      displayName: session.displayName,
      phone: session.phone,
      role: session.role,
    };
  }
  const supplier = await findSupplierCompanyName(session.supplierId);
  return {
    userId: session.userId,
    email: session.email,
    displayName: session.displayName,
    phone: session.phone,
    role: "SUPPLIER" as const,
    supplierId: session.supplierId,
    supplierStatus: session.supplierStatus,
    companyName: supplier?.companyName ?? null,
  };
}
