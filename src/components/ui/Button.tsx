import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export const buttonVariants = cva(
  "pressable inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-brand text-surface hover:bg-brand-hover",
        secondary: "border border-border bg-surface text-ink hover:border-brand/50 hover:bg-surface-subtle",
        ghost: "border border-border text-ink hover:bg-surface-subtle",
        danger: "bg-danger text-surface hover:bg-danger/90",
        dangerGhost: "border border-danger/40 text-danger hover:bg-danger/5",
      },
      size: {
        sm: "rounded-lg px-3 py-1.5 text-xs",
        md: "rounded-xl px-4 py-2 text-sm",
        lg: "rounded-xl px-6 py-3 text-sm",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  pending?: boolean;
  children: ReactNode;
}

export function Button({
  className,
  variant,
  size,
  pending = false,
  disabled,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={pending || disabled}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {pending && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
