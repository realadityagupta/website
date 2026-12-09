import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A rounded square holding a 24px line icon: the design system's "logo" mark
 * for cards (steps, features, course topics). Pass <path> elements as children.
 */
export function IconChip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-12 shrink-0 place-items-center rounded-xl border border-border bg-background/40 text-signal shadow-(--shadow-card)",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-current stroke-[1.5]" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </span>
  );
}
