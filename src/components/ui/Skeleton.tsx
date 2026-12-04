import { cn } from "@/lib/utils/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-surface-subtle", className)} />;
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border" aria-busy="true" aria-label="جارٍ التحميل">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 px-4 py-4">
          <div className="h-4 w-1/3 rounded bg-surface-subtle" />
          <div className="h-4 w-1/5 rounded bg-surface-subtle" />
          <div className="ms-auto h-4 w-16 rounded bg-surface-subtle" />
        </div>
      ))}
    </div>
  );
}
