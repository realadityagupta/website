import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A glass readout: label, hairline, large value, one line of context. */
export function Stat({
  label,
  value,
  children,
  className,
}: {
  label: string;
  value: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("glass rounded-[10px] p-4", className)}>
      <p className="border-b border-border pb-2.5 text-micro">{label}</p>
      <p className="mt-4 text-[2rem] leading-none tracking-[-0.05em]">{value}</p>
      {children && (
        <p className="mt-2.5 text-micro text-muted-foreground">{children}</p>
      )}
    </div>
  );
}
