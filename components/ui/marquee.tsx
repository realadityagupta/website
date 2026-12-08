import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Endlessly scrolling content that pauses on hover. Content renders twice and
 * the track moves by half its length, so the loop has no seam. People who
 * prefer reduced motion get a normal scrollable list instead.
 */
export function Marquee({
  children,
  axis = "x",
  reverse = false,
  seconds = 40,
  className,
}: {
  children: ReactNode;
  axis?: "x" | "y";
  reverse?: boolean;
  seconds?: number;
  className?: string;
}) {
  const vertical = axis === "y";
  const group = cn(
    "flex shrink-0",
    vertical ? "flex-col gap-4 pb-4" : "items-center gap-10 pr-10",
  );

  return (
    <div
      className={cn(
        "group/marquee overflow-hidden motion-reduce:overflow-auto",
        vertical ? "fade-y" : "fade-x",
        className,
      )}
    >
      <div
        style={{ animationDuration: `${seconds}s` }}
        className={cn(
          "flex group-focus-within/marquee:[animation-play-state:paused] group-hover/marquee:[animation-play-state:paused]",
          vertical ? "animate-marquee-y flex-col" : "animate-marquee-x w-max",
          reverse && "[animation-direction:reverse]",
        )}
      >
        <div className={group}>{children}</div>
        <div className={cn(group, "motion-reduce:hidden")} aria-hidden="true" inert>
          {children}
        </div>
      </div>
    </div>
  );
}
