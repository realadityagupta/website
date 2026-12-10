"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type NavItem = { label: string; href: string };

/**
 * The site header, always on screen. At the top of the page it's the full,
 * transparent header; once you scroll, the bar shrinks into a frosted pill.
 * The outer header keeps its height, so the page never jumps, and the empty
 * space around the pill lets clicks through to the content beneath.
 * A sentinel at the top of the page decides which (no scroll listener).
 */
export function StickyHeader({ brand, actions, nav }: { brand: ReactNode; actions: ReactNode; nav: readonly NavItem[] }) {
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting));
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <span ref={sentinelRef} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-12 w-px" />
      <header data-compact={compact ? "" : undefined} className="group/header pointer-events-none sticky top-0 z-40 h-20">
        <div className="frame h-full transition-[padding] duration-300 ease-soft group-data-compact/header:pt-3">
          <div
            className={cn(
              "pointer-events-auto flex h-20 items-center justify-between gap-4 rounded-full border border-transparent text-on-page-top",
              "transition-[height,padding,background-color,border-color,box-shadow,color] duration-300 ease-soft",
              "group-data-compact/header:h-14 group-data-compact/header:border-border group-data-compact/header:bg-card/75 group-data-compact/header:pr-2 group-data-compact/header:pl-5",
              "group-data-compact/header:text-foreground group-data-compact/header:shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)] group-data-compact/header:backdrop-blur-xl",
            )}
          >
            <div className="text-lead transition-[font-size] duration-300 group-data-compact/header:text-body">{brand}</div>
            <SiteNav items={nav} />
            <div className="flex items-center gap-3 transition-transform duration-300 group-data-compact/header:scale-90">{actions}</div>
          </div>
        </div>
      </header>
    </>
  );
}

/**
 * The main links. Where their sections exist (the landing page), the link for
 * the section in view lights up. No usePathname: it would make every page using
 * the header dynamic, and the sections' presence already says where we are.
 */
function SiteNav({ items }: { items: readonly NavItem[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.href.split("#")[1] ?? ""))
      .filter((el): el is HTMLElement => el !== null);
    // A section counts as "in view" while it crosses the middle band of the screen.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(`/#${entry.target.id}`);
          else if (entry.boundingClientRect.top > 0) setActive((current) => (current === `/#${entry.target.id}` ? null : current));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav
      aria-label="Main"
      className="hidden items-center gap-7 text-lead font-semibold tracking-tight transition-[font-size,gap] duration-300 group-data-compact/header:gap-6 group-data-compact/header:text-caption md:flex lg:gap-11 lg:group-data-compact/header:gap-8"
    >
      {items.map((item) => {
        const current = active === item.href;
        return (
          <a
            key={item.href}
            href={item.href}
            aria-current={current ? "location" : undefined}
            className={cn(
              "relative transition-[opacity,color] duration-200 hover:opacity-60",
              current && "group-data-compact/header:text-signal",
            )}
          >
            {item.label}
            <span
              aria-hidden="true"
              className={cn(
                "absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-signal transition-opacity duration-300",
                current ? "opacity-100" : "opacity-0",
              )}
            />
          </a>
        );
      })}
    </nav>
  );
}
