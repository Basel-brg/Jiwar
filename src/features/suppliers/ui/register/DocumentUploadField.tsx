"use client";

import { useId, useRef, useState } from "react";
import { FileText, Loader2, RefreshCw, Trash2, UploadCloud, CheckCircle2 } from "lucide-react";
import {
  ALLOWED_DOC_MIME,
  DOC_TYPE_LABELS,
  MAX_DOC_BYTES,
  base64DecodedBytes,
  parseDataUrl,
  type DocType,
} from "@/features/suppliers/schemas";

export type UploadedDoc = {
  docType: DocType;
  title: string;
  fileDataUrl: string;
  mimeType: string;
  fileSizeBytes: number;
};

interface DocumentUploadFieldProps {
  id: string;
  label: string;
  docType: DocType;
  value: UploadedDoc | null;
  onChange: (doc: UploadedDoc | null) => void;
  required?: boolean;
  disabled?: boolean;
  error?: string;
}

const MAX_DIMENSION = 1600;
const ACCEPT = ALLOWED_DOC_MIME.join(",");

function isAllowedMime(mime: string): boolean {
  return ALLOWED_DOC_MIME.some((allowed) => allowed === mime);
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} م.ب`;
}

function readAsDataUrl(file: File, onProgress: (percent: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    reader.onerror = () => reject(new Error("تعذّرت قراءة الملف"));
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("تعذّرت قراءة الملف"));
    };
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("الصورة تالفة أو غير مدعومة"));
    img.src = src;
  });
}

/** Resizes to <= 1600px and re-encodes as JPEG, lowering quality/size until it fits in 2MB. */
async function compressImage(sourceDataUrl: string): Promise<string> {
  const img = await loadImage(sourceDataUrl);
  let scale = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight));
  let quality = 0.8;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (ctx === null) throw new Error("المتصفح لا يدعم معالجة الصور");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const out = canvas.toDataURL("image/jpeg", quality);
    const payload = parseDataUrl(out);
    if (payload !== null && base64DecodedBytes(payload.base64) <= MAX_DOC_BYTES) return out;
    quality = Math.max(0.5, quality - 0.1);
    scale *= 0.8;
  }
  throw new Error("تعذّر تصغير الصورة إلى أقل من 2 ميغابايت");
}

export function DocumentUploadField({
  id,
  label,
  docType,
  value,
  onChange,
  required = false,
  disabled = false,
  error,
}: DocumentUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [phase, setPhase] = useState<"idle" | "reading" | "compressing">("idle");
  const [percent, setPercent] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  const busy = phase !== "idle";
  const shownError = localError ?? error ?? null;

  async function handleFile(file: File) {
    setLocalError(null);
    if (!isAllowedMime(file.type)) {
      setLocalError("نوع الملف غير مسموح، ارفع PDF أو JPG أو PNG فقط");
      return;
    }
    const isPdf = file.type === "application/pdf";
    if (isPdf && file.size > MAX_DOC_BYTES) {
      setLocalError("ملف PDF يتجاوز 2 ميغابايت، قلّل حجمه ثم أعد الرفع");
      return;
    }
    if (!isPdf && file.size > 25 * 1024 * 1024) {
      setLocalError("الصورة كبيرة جداً (الحد 25 ميغابايت قبل الضغط)");
      return;
    }

    setPercent(0);
    setPhase("reading");
    try {
      const original = await readAsDataUrl(file, setPercent);
      let finalUrl = original;
      let finalMime: string = file.type;
      if (!isPdf) {
        setPhase("compressing");
        setPercent(100);
        finalUrl = await compressImage(original);
        finalMime = "image/jpeg";
      }
      const payload = parseDataUrl(finalUrl);
      if (payload === null) throw new Error("تعذّرت معالجة الملف");
      const size = base64DecodedBytes(payload.base64);
      if (size > MAX_DOC_BYTES) throw new Error("الملف يتجاوز 2 ميغابايت");
      onChange({
        docType,
        title: `${DOC_TYPE_LABELS[docType]} - ${file.name}`.slice(0, 120),
        fileDataUrl: finalUrl,
        mimeType: finalMime,
        fileSizeBytes: size,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "تعذّر رفع الملف");
    } finally {
      setPhase("idle");
      if (inputRef.current !== null) inputRef.current.value = "";
    }
  }

  const isImage = value !== null && value.mimeType.startsWith("image/");

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
        {required && <span className="ms-1 text-danger" aria-hidden="true">*</span>}
        {required && <span className="sr-only"> (مطلوب)</span>}
      </label>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        disabled={disabled || busy}
        aria-describedby={hintId}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file !== undefined) void handleFile(file);
        }}
      />

      {busy ? (
        <div className="rounded-xl border border-border bg-surface p-4" role="status" aria-live="polite">
          <div className="flex items-center gap-2 text-sm text-ink">
            <Loader2 className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
            {phase === "reading" ? "جارٍ قراءة الملف" : "جارٍ ضغط الصورة"}
            <span className="ms-auto tabular-nums text-ink-muted">{percent}%</span>
          </div>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-subtle"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div className="h-full rounded-full bg-brand transition-[width] duration-150" style={{ width: `${percent}%` }} />
          </div>
        </div>
      ) : value === null ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="pressable flex w-full items-center gap-3 rounded-xl border border-dashed border-border bg-surface px-4 py-4 text-start hover:border-brand/50 hover:bg-surface-subtle disabled:opacity-60"
        >
          <UploadCloud className="h-6 w-6 shrink-0 text-brand" aria-hidden="true" />
          <span className="text-sm text-ink">اختر ملفاً أو صورة للمستند</span>
        </button>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value.fileDataUrl}
              alt={`معاينة ${label}`}
              className="aspect-[4/3] w-24 shrink-0 rounded-lg border border-border object-cover"
            />
          ) : (
            <span className="flex aspect-[4/3] w-24 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle">
              <FileText className="h-8 w-8 text-brand" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-medium text-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              تم تجهيز الملف
            </p>
            <p className="truncate text-sm text-ink" dir="auto">{value.title}</p>
            <p className="text-xs tabular-nums text-ink-muted">{formatSize(value.fileSizeBytes)}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="pressable inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              استبدال
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setLocalError(null);
                onChange(null);
              }}
              className="pressable inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-danger hover:bg-accent-soft disabled:opacity-60"
              aria-label={`إزالة ${label}`}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              إزالة
            </button>
          </div>
        </div>
      )}

      <p id={hintId} className="text-xs text-ink-muted">
        PDF أو JPG أو PNG، بحد أقصى <span className="tabular-nums">2</span> ميغابايت. تُضغط الصور تلقائياً.
      </p>
      {shownError !== null && (
        <p role="alert" className="text-sm text-danger">
          {shownError}
        </p>
      )}
    </div>
  );
}
