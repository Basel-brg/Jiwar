"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { DocumentUploadField, type UploadedDoc } from "@/modules/supplier/ui/DocumentUploadField";
import { DOC_TYPES, DOC_TYPE_LABELS, SYRIAN_CITIES, type DocType } from "@/modules/supplier/schemas";

type FieldErrors = Record<string, string[] | undefined>;

const inputClass =
  "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:border-brand disabled:opacity-60";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseApiError(data: unknown): { error: string; fieldErrors: FieldErrors } {
  if (!isRecord(data)) return { error: "حدث خطأ غير متوقع", fieldErrors: {} };
  const error = typeof data.error === "string" ? data.error : "حدث خطأ غير متوقع";
  const fieldErrors: FieldErrors = {};
  if (isRecord(data.fieldErrors)) {
    for (const [key, val] of Object.entries(data.fieldErrors)) {
      if (Array.isArray(val)) fieldErrors[key] = val.filter((v): v is string => typeof v === "string");
    }
  }
  return { error, fieldErrors };
}

function FieldError({ id, messages }: { id: string; messages: string[] | undefined }) {
  if (messages === undefined || messages.length === 0) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-danger">
      {messages[0]}
    </p>
  );
}

function Section({ step, title, hint, children }: { step: number; title: string; hint: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-5 border-t border-border pt-8 lg:grid-cols-[14rem_1fr] lg:gap-10">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden="true">
        <p className="font-display text-3xl font-semibold tabular-nums text-brand/30">{String(step).padStart(2, "0")}</p>
        <h2 className="mt-1 font-display text-lg font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">{hint}</p>
      </div>
      <div className="space-y-5">{children}</div>
    </fieldset>
  );
}

export function SupplierRegisterForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const [docs, setDocs] = useState<Partial<Record<DocType, UploadedDoc>>>({});
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  function toggleCity(city: string) {
    setCities((prev) => {
      if (prev.includes(city)) return prev.filter((c) => c !== city);
      if (prev.length >= 10) return prev;
      return [...prev, city];
    });
  }

  function setDoc(type: DocType, doc: UploadedDoc | null) {
    setDocs((prev) => {
      const next = { ...prev };
      if (doc === null) delete next[type];
      else next[type] = doc;
      return next;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError(null);
    setErrors({});

    const documents = DOC_TYPES.flatMap((type) => {
      const doc = docs[type];
      return doc === undefined ? [] : [doc];
    });

    setPending(true);
    try {
      const res = await fetch("/api/auth/register-supplier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          companyName,
          contactName,
          phone,
          citiesCovered: cities,
          bio,
          documents,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const parsed = parseApiError(data);
        setErrors(parsed.fieldErrors);
        setFormError(
          res.status === 409
            ? "هذا البريد الإلكتروني مسجّل مسبقاً. سجّل الدخول أو استخدم بريداً آخر."
            : parsed.error
        );
        return;
      }
      const redirectTo = isRecord(data) && typeof data.redirectTo === "string" ? data.redirectTo : "/supplier";
      router.push(redirectTo);
      router.refresh();
    } catch {
      setFormError("تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مجدداً، بياناتك محفوظة في النموذج.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-8" aria-busy={pending}>
      <Section step={1} title="المنشأة" hint="كما هي مسجّلة في وثائقك الرسمية، سيراها الجيران على صفحة المورّد.">
        <div>
          <label htmlFor="companyName" className="mb-1.5 block text-sm font-semibold text-ink">اسم المنشأة</label>
          <input id="companyName" className={inputClass} value={companyName} onChange={(e) => setCompanyName(e.target.value)} disabled={pending} autoComplete="organization" aria-invalid={errors.companyName !== undefined} aria-describedby="companyName-err" />
          <FieldError id="companyName-err" messages={errors.companyName} />
        </div>
        <div>
          <label htmlFor="bio" className="mb-1.5 block text-sm font-semibold text-ink">نبذة عن نشاطك</label>
          <textarea id="bio" rows={4} className={inputClass} value={bio} onChange={(e) => setBio(e.target.value)} disabled={pending} placeholder="ما الذي تورّده؟ منذ متى؟ ما أبرز عملائك؟" aria-invalid={errors.bio !== undefined} aria-describedby="bio-err" />
          <FieldError id="bio-err" messages={errors.bio} />
        </div>
      </Section>

      <Section step={2} title="التواصل وحساب الدخول" hint="نستخدم الهاتف لتأكيد هويتك أثناء المراجعة، والبريد لتسجيل الدخول.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="contactName" className="mb-1.5 block text-sm font-semibold text-ink">اسم المسؤول</label>
            <input id="contactName" className={inputClass} value={contactName} onChange={(e) => setContactName(e.target.value)} disabled={pending} autoComplete="name" aria-invalid={errors.contactName !== undefined} aria-describedby="contactName-err" />
            <FieldError id="contactName-err" messages={errors.contactName} />
          </div>
          <div>
            <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold text-ink">رقم الهاتف</label>
            <input id="phone" type="tel" inputMode="numeric" dir="ltr" className={`${inputClass} text-end tabular-nums`} value={phone} onChange={(e) => setPhone(e.target.value)} disabled={pending} placeholder="09XXXXXXXX" autoComplete="tel" aria-invalid={errors.phone !== undefined} aria-describedby="phone-err" />
            <FieldError id="phone-err" messages={errors.phone} />
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink">البريد الإلكتروني</label>
            <input id="email" type="email" dir="ltr" className={`${inputClass} text-end`} value={email} onChange={(e) => setEmail(e.target.value)} disabled={pending} autoComplete="email" aria-invalid={errors.email !== undefined} aria-describedby="email-err" />
            <FieldError id="email-err" messages={errors.email} />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink">كلمة المرور</label>
            <input id="password" type="password" dir="ltr" className={`${inputClass} text-end`} value={password} onChange={(e) => setPassword(e.target.value)} disabled={pending} autoComplete="new-password" aria-invalid={errors.password !== undefined} aria-describedby="password-hint password-err" />
            <p id="password-hint" className="mt-1.5 text-xs text-ink-muted">10 أحرف على الأقل.</p>
            <FieldError id="password-err" messages={errors.password} />
          </div>
        </div>
      </Section>

      <Section step={3} title="المدن المغطاة" hint="اختر حتى 10 مدن توصّل إليها. لن تظهر جمعياتك إلا لأحياء هذه المدن.">
        <div role="group" aria-label="المدن المغطاة" className="flex flex-wrap gap-2">
          {SYRIAN_CITIES.map((city) => {
            const active = cities.includes(city);
            return (
              <button
                key={city}
                type="button"
                aria-pressed={active}
                disabled={pending}
                onClick={() => toggleCity(city)}
                className={`pressable rounded-full border px-3.5 py-1.5 text-sm font-medium disabled:opacity-60 ${
                  active ? "border-brand bg-brand text-canvas" : "border-border bg-surface text-ink hover:border-brand/50"
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>
        <p className="text-xs tabular-nums text-ink-muted">المختار: {cities.length} / 10</p>
        <FieldError id="cities-err" messages={errors.citiesCovered} />
      </Section>

      <Section step={4} title="المستندات القانونية" hint="السجل التجاري إلزامي. الرخصة والرقم الضريبي اختياريان لكنهما يسرّعان المراجعة.">
        {DOC_TYPES.map((type) => (
          <DocumentUploadField
            key={type}
            id={`doc-${type}`}
            label={DOC_TYPE_LABELS[type]}
            docType={type}
            required={type === "COMMERCIAL_REGISTRY"}
            value={docs[type] ?? null}
            onChange={(doc) => setDoc(type, doc)}
            disabled={pending}
          />
        ))}
        <FieldError id="docs-err" messages={errors.documents} />
      </Section>

      <div className="space-y-4 border-t border-border pt-8">
        {formError !== null && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-accent-soft px-4 py-3 text-sm text-danger">
            {formError}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:opacity-70 sm:w-auto"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4 -scale-x-100" aria-hidden="true" />}
          {pending ? "جارٍ إرسال الطلب" : "أرسل طلب التوثيق"}
        </button>
      </div>
    </form>
  );
}
