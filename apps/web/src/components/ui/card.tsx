import type { HTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-lg border bg-[var(--bg-surface)] text-[var(--text-primary)]",
        className
      )}
      {...props}
    />
  );
}
