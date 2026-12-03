"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { z } from "zod";
import { DocumentUploadField, type UploadedDoc } from "@/modules/supplier/ui/DocumentUploadField";
import { DOC_TYPES, DOC_TYPE_LABELS, type DocType } from "@/modules/supplier/schemas";
import { apiRequest, errorMessage } from "./api";

const responseSchema = z.object({ document: z.object({ id: z.string() }) });

export function ReuploadForm() {
  const router = useRouter();
  const [docType, setDocType] = useState<DocType>("COMMERCIAL_REGISTRY");
  const [doc, setDoc] = useState<UploadedDoc | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (doc === null || pending) return;
    setPending(true);
    setError(null);
    try {
      await apiRequest("/api/supplier/documents", responseSchema, { method: "POST", body: doc });
      setDone(true);
      setDoc(null);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="reupload-type" className="block text-sm font-semibold text-ink">
          نوع المستند
        </label>
        <select
          id="reupload-type"
          value={docType}
          disabled={pending}
          onChange={(e) => {
            const next = DOC_TYPES.find((t) => t === e.target.value);
            if (next !== undefined) {
              setDocType(next);
              setDoc(null);
            }
          }}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-ink"
        >
          {DOC_TYPES.map((t) => (
            <option key={t} value={t}>
              {DOC_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>
      <DocumentUploadField
        key={docType}
        id="reupload-doc"
        label="مستند قانوني محدّث"
        docType={docType}
        value={doc}
        onChange={(d) => {
          setDoc(d);
          setDone(false);
        }}
        disabled={pending}
      />
      {error !== null && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="text-sm font-medium text-success">
          تم رفع المستند وإعادة طلبك إلى المراجعة.
        </p>
      )}
      <button
        type="submit"
        disabled={doc === null || pending}
        className="pressable inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-canvas hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
        {pending ? "جارٍ الإرسال…" : "إرسال المستند للمراجعة"}
      </button>
    </form>
  );
}
