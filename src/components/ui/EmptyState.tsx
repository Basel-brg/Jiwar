import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function EmptyState({
  title,
  message,
  icon,
  action,
  className,
}: {
  title?: string;
  message: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  if (title === undefined && icon === undefined && action === undefined) {
    return (
      <p className={cn("px-4 py-12 text-center text-sm text-ink-muted", className)}>
        {message}
      </p>
    );
  }
  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-border bg-surface p-8 text-center",
        className
      )}
    >
      {icon !== undefined && <div className="mb-3 flex justify-center">{icon}</div>}
      {title !== undefined && <p className="font-semibold text-ink">{title}</p>}
      <p className={cn("text-sm text-ink-muted", title !== undefined && "mt-1")}>{message}</p>
      {action !== undefined && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
