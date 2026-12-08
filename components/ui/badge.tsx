import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  signal: "border-signal/40 bg-signal/10 text-foreground",
  muted: "border-border bg-muted text-muted-foreground",
  outline: "border-input text-muted-foreground",
};

/** A small status label. The dot carries the tone, so it isn't colour alone. */
export function Badge({
  tone = "muted",
  children,
  className,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-micro font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", tone === "signal" ? "bg-signal" : "bg-current opacity-60")}
      />
      {children}
    </span>
  );
}
