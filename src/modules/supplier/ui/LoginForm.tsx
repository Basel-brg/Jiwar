"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogIn } from "lucide-react";

const inputClass =
  "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus-visible:border-brand disabled:opacity-60";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function LoginForm({ redirect }: { redirect?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(redirect === undefined ? { email, password } : { email, password, redirect }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setError(isRecord(data) && typeof data.error === "string" ? data.error : "تعذّر تسجيل الدخول");
        return;
      }
      const redirectTo = isRecord(data) && typeof data.redirectTo === "string" ? data.redirectTo : "/";
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("تعذّر الاتصال بالخادم. حاول مجدداً.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" aria-busy={pending}>
      <div>
        <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-ink">البريد الإلكتروني</label>
        <input id="login-email" type="email" dir="ltr" required className={`${inputClass} text-end`} value={email} onChange={(e) => setEmail(e.target.value)} disabled={pending} autoComplete="email" />
      </div>
      <div>
        <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold text-ink">كلمة المرور</label>
        <input id="login-password" type="password" dir="ltr" required className={`${inputClass} text-end`} value={password} onChange={(e) => setPassword(e.target.value)} disabled={pending} autoComplete="current-password" />
      </div>
      {error !== null && (
        <p role="alert" className="rounded-xl border border-danger/30 bg-accent-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:opacity-70"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogIn className="h-4 w-4" aria-hidden="true" />}
        {pending ? "جارٍ الدخول" : "تسجيل الدخول"}
      </button>
    </form>
  );
}
