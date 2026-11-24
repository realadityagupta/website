import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Targeting geometry around a focal object. Pass the object as children. */
export function Reticle({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  const stroke = { vectorEffect: "non-scaling-stroke" } as const;
  return (
    <div className={cn("relative aspect-square text-line", className)}>
      <svg
        viewBox="0 0 600 600"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
        className="absolute inset-0 size-full"
      >
        {[299, 228, 158, 96].map((r) => (
          <circle key={r} cx="300" cy="300" r={r} style={stroke} />
        ))}
        <path d="M0 300h600M300 0v600" opacity="0.8" style={stroke} />
        {[30, 60, 120, 150].map((angle) => (
          <line
            key={angle}
            x1="300"
            y1="2"
            x2="300"
            y2="598"
            opacity="0.25"
            transform={`rotate(${angle} 300 300)`}
            style={stroke}
          />
        ))}
        <circle
          cx="300"
          cy="300"
          r="264"
          strokeDasharray="1 22.04"
          opacity="0.9"
          className="origin-center animate-spin-slow transform-fill"
          style={stroke}
        />
        <g fill="var(--foreground)" stroke="none">
          <circle cx="300" cy="72" r="3" />
          <circle cx="300" cy="528" r="3" />
          <circle cx="72" cy="300" r="3" />
          <circle cx="528" cy="300" r="3" />
        </g>
      </svg>
      {children && (
        <div className="absolute inset-0 grid place-items-center">{children}</div>
      )}
    </div>
  );
}

/** The glowing point where a connector or rail lands. */
export function Node({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid size-6 shrink-0 place-items-center rounded-full border border-line",
        className,
      )}
    >
      <span className="absolute inset-0 animate-node-pulse rounded-full border border-line" />
      <span className="size-2.5 rounded-full bg-foreground shadow-[0_0_14px_3px_var(--node-glow)]" />
    </span>
  );
}

/**
 * A chamfered elbow line ending at a Node directly beneath it.
 * `from` is the side the horizontal run reaches out towards.
 */
export function Connector({
  from = "left",
  className,
}: {
  from?: "left" | "right";
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      aria-hidden="true"
      className={cn("h-24 w-30", from === "right" && "-scale-x-100", className)}
    >
      <path d="M0 1H92L119 28V96" stroke="var(--line)" />
      <path d="M18 1H52" stroke="var(--foreground)" strokeWidth="2" />
    </svg>
  );
}

/** A Node with a short title and explanation under it. */
export function Callout({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Node />
      <h3 className="mt-5 text-lead font-medium tracking-tight">{title}</h3>
      <p className="mt-2.5 text-body text-muted-foreground">{children}</p>
    </div>
  );
}

/** A hairline carrying small tick dots and a glowing Node. */
export function Rail({
  nodeAt = "50%",
  className,
}: {
  /** Horizontal position of the Node along the line. */
  nodeAt?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative h-px bg-line", className)} aria-hidden="true">
      <span className="absolute top-0 left-[20%] size-1 -translate-y-1/2 rounded-full bg-foreground" />
      <span className="absolute top-0 left-[27%] size-1 -translate-y-1/2 rounded-full bg-foreground" />
      <span
        className="absolute top-0 -translate-x-1/2 -translate-y-1/2"
        style={{ left: nodeAt }}
      >
        <span className="absolute top-1/2 left-1/2 size-24 -translate-1/2 rounded-full border border-line/50" />
        <span className="absolute top-1/2 left-1/2 size-14 -translate-1/2 rounded-full border border-line/70" />
        <Node className="relative border-transparent" />
      </span>
    </div>
  );
}
