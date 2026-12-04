"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

export function ErrorState({
  title,
  message,
  onRetry,
  retryLabel = "إعادة المحاولة",
  className,
}: {
  title?: string;
  message: string;
  onRetry: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-col items-center gap-3 px-4 py-12 text-center", className)}
      role="alert"
    >
      <AlertTriangle className="h-6 w-6 text-danger" aria-hidden="true" />
      {title !== undefined && <h2 className="text-lg font-bold text-ink">{title}</h2>}
      <p className="text-sm text-ink-muted">{message}</p>
      <Button variant="ghost" onClick={onRetry}>
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        {retryLabel}
      </Button>
    </div>
  );
}
