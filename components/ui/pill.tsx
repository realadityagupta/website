import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A glass tag with a solid dot. Labels a focal object or a state. */
export function Pill({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "glass inline-flex items-center gap-2.5 rounded-full py-1.5 pr-4 pl-1.5 text-caption text-foreground",
        className,
      )}
    >
      <span className="size-5 rounded-full bg-foreground" aria-hidden="true" />
      {children}
    </span>
  );
}
