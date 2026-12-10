"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const pages = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/refunds", label: "Refunds" },
];

/**
 * Terms · Privacy · Refunds, as a pill with a mint indicator that slides to
 * the current page. Lives in the (legal) layout, so it persists across the
 * three pages and the slide animates. Positioned from the DOM, no state.
 */
export function LegalSwitcher() {
  const pathname = usePathname();
  const listRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const place = () => {
      const active = listRef.current?.querySelector<HTMLElement>("[aria-current=page]");
      const indicator = indicatorRef.current;
      if (!active || !indicator) return;
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.style.transform = `translateX(${active.offsetLeft}px)`;
      indicator.style.opacity = "1";
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [pathname]);

  return (
    <nav aria-label="Policies" className="frame pt-6 md:pt-10">
      <div ref={listRef} className="relative inline-flex rounded-full border border-border bg-card/60 p-1 backdrop-blur-md">
        <span
          ref={indicatorRef}
          aria-hidden="true"
          className="absolute top-1 bottom-1 left-0 rounded-full bg-primary opacity-0 transition-[transform,width] duration-500 ease-soft"
        />
        {pages.map((page) => {
          const current = pathname === page.href;
          return (
            <Link
              key={page.href}
              href={page.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "relative z-10 rounded-full px-4 py-1.5 text-caption font-medium transition-colors duration-300 sm:px-5",
                current ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {page.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
