import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const glows = {
  left: "-left-[35vw]",
  right: "-right-[35vw]",
  center: "left-1/2 -translate-x-1/2",
};

/**
 * One band of the page. It has no background or edges of its own, so sections
 * run together as a single surface. `glow` adds soft light that fades to
 * nothing on every side, and needs the `isolate` page wrapper to sit behind.
 */
export function Section({
  glow,
  className,
  children,
  ...props
}: ComponentProps<"section"> & { glow?: keyof typeof glows }) {
  return (
    <section className={cn("relative py-16 md:py-24", className)} {...props}>
      {glow && (
        <span
          aria-hidden="true"
          className={cn(
            "glow pointer-events-none absolute top-1/2 -z-10 h-[max(100%,60rem)] w-[110vw] -translate-y-1/2",
            glows[glow],
          )}
        />
      )}
      <div className="frame">{children}</div>
    </section>
  );
}

/** The small mint square that punctuates eyebrows. */
export function SignalSquare({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block size-3.5 shrink-0 bg-mint-300", className)}
    />
  );
}

/** Mono label above a heading. Colour is inherited. */
export function Eyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 font-mono text-micro tracking-[0.18em] uppercase",
        className,
      )}
    >
      <SignalSquare className="size-2" />
      {children}
    </p>
  );
}

/** The serif italic phrase that gives each heading its emphasis. */
export function Accent({ children }: { children: ReactNode }) {
  return (
    <em className="font-accent text-[1.12em] leading-none tracking-[-0.03em] text-on-page-accent">
      {children}
    </em>
  );
}

/** Eyebrow and heading, the same way every section opens. */
export function SectionHeader({
  eyebrow,
  children,
  className,
}: {
  eyebrow: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Eyebrow className="text-muted-foreground">{eyebrow}</Eyebrow>
      <h2 className="mt-5 max-w-[17em] text-title">{children}</h2>
    </div>
  );
}
