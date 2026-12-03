"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import {
  createGoogleProvider,
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
} from "@/lib/firebase-client";

const inputClass =
  "w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus-visible:border-brand disabled:opacity-60";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getFirebaseErrorCode(err: unknown): string | null {
  if (isRecord(err) && typeof err.code === "string") {
    return err.code;
  }
  return null;
}

function mapFirebaseErrorArabic(code: string | null): string {
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "تم إغلاق نافذة تسجيل الدخول قبل الإكمال.";
    case "auth/email-already-in-use":
      return "هذا البريد الإلكتروني مسجّل مسبقاً. انتقل إلى تبويب تسجيل الدخول.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
    case "auth/weak-password":
      return "كلمة المرور ضعيفة، يجب أن تكون 8 أحرف على الأقل.";
    case "auth/unauthorized-domain":
      return "هذا النطاق غير مضاف في Authorized Domains ضمن إعدادات Firebase Auth.";
    case "auth/network-request-failed":
      return "تعذّر الاتصال بخدمة المصادقة. تحقق من اتصال الإنترنت.";
    default:
      return "تعذّر إكمال المصادقة حالياً. حاول مجدداً.";
  }
}

export function LoginForm({
  redirect,
  initialMode = "login",
}: {
  redirect?: string;
  initialMode?: "login" | "register";
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firebaseEnabled = isFirebaseClientConfigured();
  const busy = pending || googlePending;

  async function exchangeFirebaseToken(
    idToken: string,
    extra?: { displayName?: string; phone?: string }
  ): Promise<void> {
    const payload: Record<string, string> = { idToken };
    if (extra?.displayName && extra.displayName.trim().length >= 2) {
      payload.displayName = extra.displayName.trim();
    }
    if (extra?.phone && extra.phone.trim().length > 0) {
      payload.phone = extra.phone.trim();
    }
    if (redirect !== undefined) {
      payload.redirect = redirect;
    }

    const res = await fetch("/api/auth/firebase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      setError(
        isRecord(data) && typeof data.error === "string"
          ? data.error
          : "تعذّر التحقق من الجلسة."
      );
      return;
    }
    const redirectTo =
      isRecord(data) && typeof data.redirectTo === "string"
        ? data.redirectTo
        : "/suppliers";
    router.push(redirectTo);
    router.refresh();
  }

  async function onGoogleClick() {
    if (busy) return;
    const auth = getFirebaseClientAuth();
    if (auth === null) {
      setError("تسجيل الدخول عبر Google غير مهيّأ حالياً.");
      return;
    }
    setError(null);
    setGooglePending(true);
    try {
      const cred = await signInWithPopup(auth, createGoogleProvider());
      const idToken = await cred.user.getIdToken();
      await exchangeFirebaseToken(idToken);
    } catch (err: unknown) {
      setError(mapFirebaseErrorArabic(getFirebaseErrorCode(err)));
    } finally {
      setGooglePending(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setPending(true);

    try {
      if (mode === "register") {
        const cleanPhone = phone.replace(/[\s-]+/g, "");
        if (!/^09\d{8}$/.test(cleanPhone)) {
          setError("رقم الهاتف يجب أن يكون سورياً بصيغة 09XXXXXXXX");
          return;
        }
        if (password.length < 8) {
          setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
          return;
        }

        const auth = getFirebaseClientAuth();
        if (auth !== null) {
          try {
            const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
            const idToken = await cred.user.getIdToken();
            await exchangeFirebaseToken(idToken, {
              displayName: displayName.trim(),
              phone: cleanPhone,
            });
            return;
          } catch (fbErr: unknown) {
            const code = getFirebaseErrorCode(fbErr);
            if (code === "auth/operation-not-allowed") {
              // Fall through to local Argon2id registration if Email/Password isn't enabled in Firebase.
            } else {
              setError(mapFirebaseErrorArabic(code));
              return;
            }
          }
        }

        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: displayName.trim(),
            email: email.trim(),
            phone: cleanPhone,
            password,
            ...(redirect === undefined ? {} : { redirect }),
          }),
        });
        const data: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          setError(
            isRecord(data) && typeof data.error === "string"
              ? data.error
              : "تعذّر إنشاء الحساب."
          );
          return;
        }
        const redirectTo =
          isRecord(data) && typeof data.redirectTo === "string"
            ? data.redirectTo
            : "/suppliers";
        router.push(redirectTo);
        router.refresh();
        return;
      }

      // Login mode: try local Argon2id account first (Admin / Supplier / local User).
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          redirect === undefined ? { email, password } : { email, password, redirect }
        ),
      });
      const data: unknown = await res.json().catch(() => null);
      if (res.ok) {
        const redirectTo =
          isRecord(data) && typeof data.redirectTo === "string" ? data.redirectTo : "/suppliers";
        router.push(redirectTo);
        router.refresh();
        return;
      }

      // If local password login failed with 401 and Firebase Auth is configured, try Firebase Email/Password.
      const auth = getFirebaseClientAuth();
      if (res.status === 401 && auth !== null) {
        try {
          const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
          const idToken = await cred.user.getIdToken();
          await exchangeFirebaseToken(idToken);
          return;
        } catch {
          // Keep original error message below.
        }
      }

      setError(
        isRecord(data) && typeof data.error === "string"
          ? data.error
          : "البريد الإلكتروني أو كلمة المرور غير صحيحة"
      );
    } catch {
      setError("تعذّر الاتصال بالخادم. حاول مجدداً.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Mode Switcher Tabs */}
      <div
        role="tablist"
        aria-label="نوع العملية"
        className="grid grid-cols-2 rounded-xl border border-border bg-canvas p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => {
            setMode("login");
            setError(null);
          }}
          disabled={busy}
          className={`pressable rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            mode === "login"
              ? "bg-brand text-canvas"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          تسجيل الدخول
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => {
            setMode("register");
            setError(null);
          }}
          disabled={busy}
          className={`pressable rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            mode === "register"
              ? "bg-brand text-canvas"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          إنشاء حساب جديد
        </button>
      </div>

      {/* Google Sign-In Button */}
      {firebaseEnabled && (
        <>
          <button
            type="button"
            onClick={() => void onGoogleClick()}
            disabled={busy}
            className="pressable inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-semibold text-ink hover:border-brand/50 disabled:opacity-60"
          >
            {googlePending ? (
              <Loader2 className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28a12 12 0 0 0 0 10.78l4-3.1Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
                />
              </svg>
            )}
            {googlePending ? "جارٍ المتابعة عبر Google..." : "المتابعة باستخدام Google"}
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-1 border-t border-border" />
            <span className="px-3 text-xs text-ink-muted">أو بالبريد الإلكتروني</span>
            <div className="flex-1 border-t border-border" />
          </div>
        </>
      )}

      <form onSubmit={onSubmit} className="space-y-4" aria-busy={busy}>
        {mode === "register" && (
          <>
            <div>
              <label
                htmlFor="auth-name"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                الاسم الكامل
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                maxLength={60}
                placeholder="مثال: أحمد الدمشقي"
                className={inputClass}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={busy}
                autoComplete="name"
              />
            </div>
            <div>
              <label
                htmlFor="auth-phone"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                رقم الهاتف السوري
              </label>
              <input
                id="auth-phone"
                type="tel"
                dir="ltr"
                required
                placeholder="09XXXXXXXX"
                className={`${inputClass} tabular-nums text-end`}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={busy}
                autoComplete="tel"
              />
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            البريد الإلكتروني
          </label>
          <input
            id="login-email"
            type="email"
            dir="ltr"
            required
            className={`${inputClass} text-end`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            autoComplete="email"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            كلمة المرور
          </label>
          <input
            id="login-password"
            type="password"
            dir="ltr"
            required
            minLength={mode === "register" ? 8 : 1}
            className={`${inputClass} text-end`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
          />
        </div>

        {error !== null && (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-accent-soft px-4 py-3 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:opacity-70"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : mode === "register" ? (
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          ) : (
            <LogIn className="h-4 w-4" aria-hidden="true" />
          )}
          {pending
            ? mode === "register"
              ? "جارٍ إنشاء الحساب..."
              : "جارٍ الدخول..."
            : mode === "register"
              ? "إنشاء حساب والمتابعة"
              : "تسجيل الدخول"}
        </button>
      </form>
    </div>
  );
}
