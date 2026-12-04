"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

export interface ConfirmConfig {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  typedPhrase?: string;
  reason?: { label: string; minLength: number; required: boolean };
  onConfirm: (reason: string) => Promise<string | null>;
}

const fieldInputClass =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 disabled:opacity-60";

export function ConfirmDialog({ config, onClose }: { config: ConfirmConfig; onClose: () => void }) {
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && !pending) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, pending]);

  const reasonOk =
    config.reason === undefined ||
    (!config.reason.required && reason.trim().length === 0) ||
    reason.trim().length >= config.reason.minLength;
  const phraseOk = config.typedPhrase === undefined || typed.trim() === config.typedPhrase;

  async function submit(): Promise<void> {
    if (pending || !reasonOk || !phraseOk) return;
    setPending(true);
    setError(null);
    const err = await config.onConfirm(reason.trim());
    setPending(false);
    if (err === null) onClose();
    else setError(err);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="إلغاء"
        onClick={pending ? undefined : onClose}
        className="absolute inset-0 bg-ink/50"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-2xl"
      >
        <h3 id="confirm-title" className="text-base font-bold text-ink">
          {config.title}
        </h3>
        <p className="text-sm leading-relaxed text-ink-muted">{config.description}</p>
        {config.reason !== undefined && (
          <div className="space-y-1">
            <label htmlFor="confirm-reason" className="block text-xs font-semibold text-ink-muted">
              {config.reason.label}
            </label>
            <textarea
              id="confirm-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={fieldInputClass}
            />
          </div>
        )}
        {config.typedPhrase !== undefined && (
          <div className="space-y-1">
            <label htmlFor="confirm-typed" className="block text-xs font-semibold text-ink-muted">
              {`اكتب «${config.typedPhrase}» للتأكيد`}
            </label>
            <input
              id="confirm-typed"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className={fieldInputClass}
              autoComplete="off"
            />
          </div>
        )}
        {error !== null && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            تراجع
          </Button>
          <Button
            variant={config.danger === true ? "danger" : "primary"}
            pending={pending}
            disabled={!reasonOk || !phraseOk}
            onClick={() => void submit()}
          >
            {config.confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
