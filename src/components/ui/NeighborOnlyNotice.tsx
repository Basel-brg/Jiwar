import Link from "next/link";
import { ShieldAlert } from "lucide-react";

interface NeighborOnlyNoticeProps {
  title: string;
  body: string;
  homeHref: string;
  homeLabel: string;
}

/** Shown to SUPPLIER / ADMIN sessions in place of neighbor-only forms (join / create a pool). */
export function NeighborOnlyNotice({ title, body, homeHref, homeLabel }: NeighborOnlyNoticeProps) {
  return (
    <section
      role="status"
      aria-label={title}
      className="rounded-2xl border border-gold/50 bg-gold-soft/60 p-6"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-gold">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="flex-1">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{body}</p>
        </div>
      </div>
      <div className="mt-5">
        <Link
          href={homeHref}
          className="pressable inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-canvas hover:bg-brand-hover"
        >
          {homeLabel}
        </Link>
      </div>
    </section>
  );
}
