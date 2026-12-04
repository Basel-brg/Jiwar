import type { HTMLAttributes, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 font-semibold",
  {
    variants: {
      variant: {
        default: "border border-border bg-surface-subtle text-ink",
        brand: "border border-brand/30 bg-brand/10 text-brand",
        accent: "border border-accent/40 bg-accent-soft text-ink",
        gold: "border border-gold/50 bg-gold-soft text-ink",
        success: "bg-success text-surface",
        successSoft: "border border-success/30 bg-success/10 text-success",
        danger: "bg-danger text-surface",
        dangerSoft: "bg-danger/10 text-danger",
        neutral: "bg-surface-subtle text-ink-muted",
      },
      size: {
        sm: "rounded-md px-2 py-0.5 text-xs",
        pill: "rounded-full px-2.5 py-0.5 text-xs",
        md: "rounded-full px-3 py-1 text-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "sm",
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  children: ReactNode;
}

export function Badge({ className, variant, size, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)} {...props}>
      {children}
    </span>
  );
}
