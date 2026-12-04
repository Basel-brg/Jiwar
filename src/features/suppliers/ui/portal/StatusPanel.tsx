import { CheckCircle2, Circle, FileText, Clock3, XCircle, PauseCircle } from "lucide-react";
import type { SupplierVerificationStatus } from "@/types/contracts";
import { DOC_TYPE_LABELS, type DocType } from "@/features/suppliers/schemas";
import { ReuploadForm } from "./ReuploadForm";
import { formatSupplierDate as formatDate } from "../suppliers-client";

export interface ProfileView {
  companyName: string;
  status: SupplierVerificationStatus;
  rejectionReason: string | null;
  createdAt: string;
  documents: { id: string; docType: DocType; title: string; fileSizeBytes: number; uploadedAt: string }[];
}

function sizeLabel(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} ك.ب` : `${(bytes / (1024 * 1024)).toFixed(2)} م.ب`;
}

const DECISION_LABEL: Record<SupplierVerificationStatus, string> = {
  PENDING: "القرار النهائي",
  APPROVED: "تم التوثيق",
  REJECTED: "تم رفض الطلب",
  SUSPENDED: "تم تجميد الحساب",
};

export function StatusPanel({ profile }: { profile: ProfileView }) {
  const { status } = profile;
  const decided = status !== "PENDING";
  const steps = [
    { label: "تم تقديم الطلب", sub: formatDate(profile.createdAt), done: true },
    { label: "قيد المراجعة من فريق جِوار", sub: decided ? "اكتملت المراجعة" : "جارٍ فحص مستنداتك", done: decided, current: !decided },
    { label: DECISION_LABEL[status], sub: decided ? "" : "بانتظار المراجعة", done: decided, current: false },
  ];
  const canReupload = status === "PENDING" || status === "REJECTED";

  return (
    <div className="space-y-6">
      <section aria-labelledby="timeline-h" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h2 id="timeline-h" className="mb-4 text-lg font-bold text-ink">حالة طلب التوثيق</h2>
        <ol className="space-y-4">
          {steps.map((s) => (
            <li key={s.label} className="flex items-start gap-3">
              {s.done ? (
                status === "REJECTED" && s.label === DECISION_LABEL.REJECTED ? (
                  <XCircle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden="true" />
                ) : status === "SUSPENDED" && s.label === DECISION_LABEL.SUSPENDED ? (
                  <PauseCircle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                )
              ) : s.current ? (
                <Clock3 className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
              ) : (
                <Circle className="mt-0.5 size-5 shrink-0 text-ink-muted" aria-hidden="true" />
              )}
              <div>
                <p className="font-semibold text-ink">{s.label}</p>
                {s.sub.length > 0 && <p className="text-sm tabular-nums text-ink-muted">{s.sub}</p>}
              </div>
            </li>
          ))}
        </ol>

        {status === "REJECTED" && (
          <div role="alert" className="mt-5 rounded-xl bg-accent-soft p-4">
            <p className="text-sm font-bold text-danger">سبب الرفض</p>
            <p className="mt-1 text-sm text-ink">{profile.rejectionReason ?? "لم يُذكر سبب."}</p>
          </div>
        )}
        {status === "SUSPENDED" && (
          <p className="mt-5 rounded-xl bg-accent-soft p-4 text-sm text-ink">
            حسابك مجمّد حالياً. تواصل مع إدارة جِوار لمعرفة التفاصيل.
          </p>
        )}
        <p className="mt-5 text-sm text-ink-muted">
          العروض والجمعيات مخفية حتى يتم توثيق حسابك، ولا يظهر عرضك للجيران قبل ذلك.
        </p>
      </section>

      <section aria-labelledby="docs-h" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h2 id="docs-h" className="mb-4 text-lg font-bold text-ink">المستندات المرفوعة</h2>
        {profile.documents.length === 0 ? (
          <p className="text-sm text-ink-muted">لا توجد مستندات مرفوعة.</p>
        ) : (
          <ul className="divide-y divide-border">
            {profile.documents.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-3">
                <FileText className="size-5 shrink-0 text-brand" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{d.title}</p>
                  <p className="text-xs text-ink-muted">
                    {DOC_TYPE_LABELS[d.docType]} · <span className="tabular-nums">{sizeLabel(d.fileSizeBytes)}</span> ·{" "}
                    <span className="tabular-nums">{formatDate(d.uploadedAt)}</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canReupload && (
        <section aria-labelledby="reupload-h" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2 id="reupload-h" className="mb-1 text-lg font-bold text-ink">رفع مستند محدّث</h2>
          <p className="mb-4 text-sm text-ink-muted">
            {status === "REJECTED"
              ? "ارفع مستنداً مصححاً وسيُعاد طلبك تلقائياً إلى المراجعة."
              : "يمكنك إضافة مستند آخر لتسريع المراجعة."}
          </p>
          <ReuploadForm />
        </section>
      )}
    </div>
  );
}
