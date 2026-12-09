"use client";

import { useEffect, useRef, type ComponentProps, type CSSProperties, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

/** Moves the `spotlight` utility's light to the cursor. Use on any card surface. */
export function trackSpotlight(event: PointerEvent<HTMLElement>) {
  const el = event.currentTarget;
  const box = el.getBoundingClientRect();
  el.style.setProperty("--spot-x", `${event.clientX - box.left}px`);
  el.style.setProperty("--spot-y", `${event.clientY - box.top}px`);
}

/**
 * A div with the shared card surface and a light that follows the cursor.
 * `surface={false}` keeps only the light, for cards that paint their own background.
 */
export function Spotlight({ className, surface = true, ...props }: ComponentProps<"div"> & { surface?: boolean }) {
  return <div onPointerMove={trackSpotlight} className={cn(surface && "surface-card", "spotlight", className)} {...props} />;
}

/**
 * Rises into view the first time it scrolls on screen. `delay` staggers a row
 * of items. Reduced-motion users get it instantly (globals.css stops transitions).
 */
export function Reveal({ delay = 0, className, style, ...props }: ComponentProps<"div"> & { delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.revealed = "";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("reveal", className)}
      style={{ ...style, "--reveal-delay": `${delay}ms` } as CSSProperties}
      {...props}
    />
  );
}
