"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  KeyRound,
  Loader2,
  LogOut,
  PackageCheck,
  PlusCircle,
  RotateCcw,
} from "lucide-react";
import {
  accountOverviewSchema,
  changePasswordSchema,
  updateProfileSchema,
  type AccountOverview,
} from "@/modules/account/schemas";
import { STATUS_LABELS } from "@/modules/pools/ui/public-api";
import { ToastView, useToast } from "@/modules/supplier/portal/ui/Toast";
import { useSignOut } from "@/modules/account/ui/useSignOut";
import type { PoolStatus } from "@/types/contracts";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: AccountOverview };

type FieldErrors = Partial<Record<string, string>>;

const ROLE_LABELS: Record<AccountOverview["profile"]["role"], string> = {
  USER: "حساب جار",
  SUPPLIER: "حساب مورّد",
  ADMIN: "مدير المنصة",
};

const memberSinceFormat = new Intl.DateTimeFormat("ar-SY-u-nu-latn", {
  year: "numeric",
  month: "long",
});

function readFieldErrors(data: unknown): FieldErrors {
  if (typeof data !== "object" || data === null || !("fieldErrors" in data)) return {};
  const raw = data.fieldErrors;
  if (typeof raw !== "object" || raw === null) return {};
  const out: FieldErrors = {};
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value) && typeof value[0] === "string") out[key] = value[0];
  }
  return out;
}

function readError(data: unknown, fallback: string): string {
  if (typeof data === "object" && data !== null && "error" in data && typeof data.error === "string") {
    return data.error;
  }
  return fallback;
}

function statusPillClass(status: PoolStatus): string {
  switch (status) {
    case "OPEN":
      return "border-accent/30 bg-accent-soft text-accent";
    case "LOCKED":
      return "border-gold/30 bg-gold-soft text-gold";
    case "SHIPPING":
      return "border-brand/30 bg-brand/10 text-brand";
    case "DELIVERED":
      return "border-success/30 bg-success/10 text-success";
  }
}

const inputClass =
  "w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink transition-colors placeholder:text-ink-muted/70 focus:border-brand focus:bg-surface focus:outline-none aria-[invalid=true]:border-danger";

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (message === undefined) return null;
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-danger">
      {message}
    </p>
  );
}

function SubmitButton({
  pending,
  label,
  pendingLabel,
  disabled = false,
}: {
  pending: boolean;
  label: string;
  pendingLabel: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="pressable inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-surface hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {pending ? pendingLabel : label}
    </button>
  );
}

function AccountSkeleton() {
  return (
    <div aria-busy="true" aria-label="جاري تحميل بيانات حسابك" className="animate-pulse space-y-8">
      <div className="space-y-3">
        <div className="h-10 w-64 rounded-xl bg-surface-subtle" />
        <div className="h-4 w-80 rounded-lg bg-surface-subtle" />
      </div>
      <div className="h-20 rounded-2xl bg-surface-subtle" />
      <div className="h-72 rounded-2xl bg-surface-subtle" />
    </div>
  );
}

function ProfileForm({
  data,
  onSaved,
  notify,
}: {
  data: AccountOverview;
  onSaved: (next: { displayName: string | null; phone: string | null }) => void;
  notify: (kind: "success" | "error", text: string) => void;
}) {
  const [displayName, setDisplayName] = useState<string>(data.profile.displayName ?? "");
  const [phone, setPhone] = useState<string>(data.profile.phone ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState<boolean>(false);

  const dirty =
    displayName.trim() !== (data.profile.displayName ?? "") || phone.trim() !== (data.profile.phone ?? "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = updateProfileSchema.safeParse({ displayName, phone });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({ displayName: flat.displayName?.[0], phone: flat.phone?.[0] });
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setErrors(readFieldErrors(body));
        notify("error", readError(body, "تعذّر حفظ التعديلات، حاول مجدداً"));
        return;
      }
      onSaved({
        displayName: parsed.data.displayName,
        phone: parsed.data.phone.length > 0 ? parsed.data.phone : null,
      });
      notify("success", "تم حفظ بياناتك");
    } catch {
      notify("error", "تعذّر الاتصال بالخادم، تحقق من الإنترنت وحاول مجدداً");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="account-name" className="mb-1.5 block text-sm font-semibold text-ink">
            الاسم الظاهر للجيران
          </label>
          <input
            id="account-name"
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            aria-invalid={errors.displayName !== undefined}
            aria-describedby={errors.displayName !== undefined ? "account-name-error" : undefined}
            className={inputClass}
          />
          <FieldError id="account-name-error" message={errors.displayName} />
        </div>
        <div>
          <label htmlFor="account-phone" className="mb-1.5 block text-sm font-semibold text-ink">
            رقم الجوال
          </label>
          <input
            id="account-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            dir="ltr"
            placeholder="09XXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={errors.phone !== undefined}
            aria-describedby={errors.phone !== undefined ? "account-phone-error" : "account-phone-hint"}
            className={`${inputClass} text-end tabular-nums`}
          />
          {errors.phone !== undefined ? (
            <FieldError id="account-phone-error" message={errors.phone} />
          ) : (
            <p id="account-phone-hint" className="mt-1.5 text-xs text-ink-muted">
              يُستخدم لتعبئة نموذج الانضمام وللتواصل عند الاستلام.
            </p>
          )}
        </div>
      </div>
      <div>
        <span className="mb-1.5 block text-sm font-semibold text-ink">البريد الإلكتروني</span>
        <p dir="ltr" className="text-end text-sm text-ink-muted">
          {data.profile.email}
        </p>
      </div>
      <SubmitButton pending={pending} disabled={!dirty} label="حفظ التعديلات" pendingLabel="جاري الحفظ..." />
    </form>
  );
}

function PasswordForm({ notify }: { notify: (kind: "success" | "error", text: string) => void }) {
  const [currentPassword, setCurrentPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState<boolean>(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({ currentPassword: flat.currentPassword?.[0], newPassword: flat.newPassword?.[0] });
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) {
        const body: unknown = await res.json().catch(() => null);
        setErrors(readFieldErrors(body));
        notify("error", readError(body, "تعذّر تغيير كلمة المرور، حاول مجدداً"));
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      notify("success", "تم تغيير كلمة المرور");
    } catch {
      notify("error", "تعذّر الاتصال بالخادم، تحقق من الإنترنت وحاول مجدداً");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="current-password" className="mb-1.5 block text-sm font-semibold text-ink">
            كلمة المرور الحالية
          </label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            dir="ltr"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            aria-invalid={errors.currentPassword !== undefined}
            aria-describedby={errors.currentPassword !== undefined ? "current-password-error" : undefined}
            className={inputClass}
          />
          <FieldError id="current-password-error" message={errors.currentPassword} />
        </div>
        <div>
          <label htmlFor="new-password" className="mb-1.5 block text-sm font-semibold text-ink">
            كلمة المرور الجديدة
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            dir="ltr"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            aria-invalid={errors.newPassword !== undefined}
            aria-describedby={errors.newPassword !== undefined ? "new-password-error" : "new-password-hint"}
            className={inputClass}
          />
          {errors.newPassword !== undefined ? (
            <FieldError id="new-password-error" message={errors.newPassword} />
          ) : (
            <p id="new-password-hint" className="mt-1.5 text-xs text-ink-muted">
              10 أحرف على الأقل.
            </p>
          )}
        </div>
      </div>
      <SubmitButton pending={pending} label="تغيير كلمة المرور" pendingLabel="جاري التغيير..." />
    </form>
  );
}

function Section({ id, title, description, children }: { id: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-5 border-t border-border py-9 lg:grid-cols-[16rem_1fr] lg:gap-12">
      <div>
        <h2 id={id} className="text-lg font-bold text-ink">
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export function AccountView() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const { toast, show } = useToast();
  const { signOutNow, signingOut } = useSignOut();

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const res = await fetch("/api/account", { cache: "no-store", signal: controller.signal });
      clearTimeout(timer);
      if (res.status === 401) {
        router.replace("/login?redirect=/account");
        return;
      }
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setState({ status: "error", message: readError(body, "تعذّر تحميل بيانات حسابك حالياً.") });
        return;
      }
      const parsed = accountOverviewSchema.safeParse(body);
      if (!parsed.success) {
        setState({ status: "error", message: "وصلت بيانات غير متوقعة من الخادم." });
        return;
      }
      setState({ status: "ready", data: parsed.data });
    } catch {
      setState({ status: "error", message: "تعذّر الاتصال بالخادم، تحقق من الإنترنت." });
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleProfileSaved = useCallback(
    (next: { displayName: string | null; phone: string | null }) => {
      setState((prev) =>
        prev.status === "ready"
          ? { status: "ready", data: { ...prev.data, profile: { ...prev.data.profile, ...next } } }
          : prev
      );
      router.refresh();
    },
    [router]
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {state.status === "loading" && <AccountSkeleton />}

      {state.status === "error" && (
        <div role="alert" className="rounded-2xl border border-danger/25 bg-surface p-8 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-danger" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-bold text-ink">لم نتمكن من فتح حسابك</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{state.message}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="pressable mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-surface hover:bg-brand-hover"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            إعادة المحاولة
          </button>
        </div>
      )}

      {state.status === "ready" && (
        <AccountContent
          data={state.data}
          onProfileSaved={handleProfileSaved}
          notify={show}
          onSignOut={() => void signOutNow()}
          signingOut={signingOut}
        />
      )}

      <ToastView toast={toast} />
    </div>
  );
}

function AccountContent({
  data,
  onProfileSaved,
  notify,
  onSignOut,
  signingOut,
}: {
  data: AccountOverview;
  onProfileSaved: (next: { displayName: string | null; phone: string | null }) => void;
  notify: (kind: "success" | "error", text: string) => void;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const { profile, stats, createdPools } = data;
  const name = profile.displayName ?? profile.email.split("@")[0] ?? profile.email;
  const initial = name.trim().charAt(0);
  const usesGoogle = profile.providers.some((p) => p.toLowerCase().includes("google"));

  return (
    <>
      <header className="flex flex-col gap-6 pb-9 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand text-2xl font-bold text-surface"
          >
            {initial}
          </span>
          <div>
            <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-3xl">{name}</h1>
            <p className="mt-1 text-sm text-ink-muted">
              {ROLE_LABELS[profile.role]} · عضو منذ{" "}
              <span className="tabular-nums">{memberSinceFormat.format(new Date(profile.createdAt))}</span>
            </p>
          </div>
        </div>
        <Link
          href="/my-orders"
          className="pressable inline-flex items-center gap-2 self-start rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-brand hover:border-brand/50 sm:self-auto"
        >
          <PackageCheck className="h-4 w-4" aria-hidden="true" />
          طلباتي وأكواد الاستلام
        </Link>
      </header>

      <dl className="grid grid-cols-2 divide-border rounded-2xl border border-border bg-surface sm:grid-cols-4 sm:divide-x sm:divide-x-reverse">
        {[
          { label: "جمعيات انضممت لها", value: stats.joinedPools },
          { label: "بانتظار الاستلام", value: stats.activeJoins },
          { label: "طلبات استلمتها", value: stats.pickedUp },
          { label: "جمعيات فتحتها", value: stats.createdPools },
        ].map((item) => (
          <div key={item.label} className="px-5 py-4">
            <dt className="text-xs text-ink-muted">{item.label}</dt>
            <dd className="mt-1 text-2xl font-bold text-ink tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6">
        <Section id="profile-heading" title="بياناتي" description="الاسم ورقم الجوال الذي يراه المورّد عند تسليم طلبك.">
          <ProfileForm data={data} onSaved={onProfileSaved} notify={notify} />
        </Section>

        <Section
          id="password-heading"
          title="كلمة المرور"
          description={
            profile.hasPassword
              ? "غيّر كلمة المرور التي تدخل بها بالبريد الإلكتروني."
              : "حسابك يدخل عبر Google، فلا توجد كلمة مرور خاصة بجوار."
          }
        >
          {profile.hasPassword ? (
            <PasswordForm notify={notify} />
          ) : (
            <div className="flex items-start gap-3 rounded-xl bg-surface-subtle px-4 py-3.5 text-sm text-ink">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <p>
                {usesGoogle ? "تدخل إلى جوار بحساب Google." : "تدخل إلى جوار عبر مزوّد خارجي."} لتغيير كلمة المرور
                غيّرها من إعدادات حسابك هناك.
              </p>
            </div>
          )}
        </Section>

        <Section id="pools-heading" title="جمعيات فتحتها" description="آخر الجمعيات التي فتحتها لحيك وحالتها الآن.">
          {createdPools.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border px-5 py-8 text-center">
              <p className="text-sm text-ink-muted">لم تفتح أي جمعية بعد. افتح أول جمعية لحيك ووفّر مع جيرانك.</p>
              <Link
                href="/create"
                className="pressable mt-4 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-surface hover:bg-brand-hover"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                افتح جمعية
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
              {createdPools.map((pool) => (
                <li key={pool.id}>
                  <Link
                    href={`/pools/${pool.slug}`}
                    className="group flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-canvas"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{pool.title}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {pool.neighborhood}، {pool.city} ·{" "}
                        <span className="tabular-nums">
                          {pool.claimedUnits}/{pool.maxUnits}
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`hidden rounded-full border px-2.5 py-0.5 text-xs font-semibold sm:inline-block ${statusPillClass(pool.status)}`}
                      >
                        {STATUS_LABELS[pool.status]}
                      </span>
                      <ArrowLeft
                        className="h-4 w-4 text-ink-muted transition-transform group-hover:-translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </li>
              ))}
              {stats.createdPools > createdPools.length && (
                <li>
                  <Link
                    href="/my-orders?tab=created"
                    className="block px-4 py-3 text-center text-sm font-semibold text-brand hover:bg-canvas"
                  >
                    عرض كل جمعياتك (<span className="tabular-nums">{stats.createdPools}</span>)
                  </Link>
                </li>
              )}
            </ul>
          )}
        </Section>

        <Section id="session-heading" title="تسجيل الخروج" description="اخرج من حسابك على هذا الجهاز.">
          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            className="pressable inline-flex items-center gap-2 rounded-xl border border-danger/30 bg-surface px-4 py-2.5 text-sm font-semibold text-danger hover:bg-danger/5 disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            {signingOut ? "جاري الخروج..." : "تسجيل الخروج"}
          </button>
        </Section>
      </div>
    </>
  );
}
