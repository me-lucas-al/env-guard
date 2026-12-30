import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
  {
    variants: {
      variant: {
        neutral: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
        amber: "border-amber-500/30 bg-amber-500/12 text-amber-400",
        development: "border-sky-500/30 bg-sky-500/10 text-sky-400",
        staging: "border-amber-500/30 bg-amber-500/10 text-amber-400",
        production: "border-rose-500/30 bg-rose-500/10 text-rose-400",
        verified: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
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
