import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
  {
    variants: {
      variant: {
        neutral: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
        amber:
          "border-[var(--badge-amber-border)] bg-[var(--badge-amber-bg)] text-[var(--badge-amber-text)]",
        development:
          "border-[var(--status-dev)]/35 bg-[var(--status-dev)]/12 text-[var(--status-dev)]",
        staging:
          "border-[var(--status-staging)]/35 bg-[var(--status-staging)]/12 text-[var(--status-staging)]",
        production:
          "border-[var(--status-prod)]/35 bg-[var(--status-prod)]/12 text-[var(--status-prod)]",
        verified:
          "border-[var(--status-verified)]/35 bg-[var(--status-verified)]/12 text-[var(--status-verified)]"
      }
    },
    defaultVariants: {
      variant: "neutral"
    }
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
