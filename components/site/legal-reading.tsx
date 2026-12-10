"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Item = { id: string; title: string };

/** How far through `article` the reader is, 0 to 1. */
function progressOf(article: HTMLElement): number {
  const box = article.getBoundingClientRect();
  const total = box.height - window.innerHeight * 0.6;
  return total <= 0 ? 1 : Math.min(1, Math.max(0, -box.top / total));
}

/**
 * The reading aids: a mint progress line at the top of the window, and the
 * "On this page" list, which follows the section in view with a gliding Node
 * marker and shows how much is read. Without JavaScript it's a plain list of links.
 */
export function LegalReading({ items, articleId }: { items: Item[]; articleId: string }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const [percent, setPercent] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);

  // Progress and the active section, once per scroll frame. Measured directly,
  // so a jump straight to #section (a shared link) is right too.
  useEffect(() => {
    const article = document.getElementById(articleId);
    if (!article) return;
    const sections = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => el !== null);
    let frame = 0;
    const update = () => {
      frame = 0;
      const value = progressOf(article);
      if (barRef.current) barRef.current.style.transform = `scaleX(${value})`;
      setPercent(Math.round(value * 100));
      // The last heading above the upper third of the screen (below the sticky header).
      const line = Math.max(120, window.innerHeight * 0.33);
      let current = sections[0]?.id ?? "";
      for (const section of sections) if (section.getBoundingClientRect().top <= line) current = section.id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [articleId, items]);

  // The Node marker glides to the active entry.
  useEffect(() => {
    const link = listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(active)}"]`);
    if (link && markerRef.current) {
      markerRef.current.style.transform = `translateY(${link.offsetTop + link.offsetHeight / 2 - 6}px)`;
      markerRef.current.style.opacity = "1";
    }
  }, [active]);

  return (
    <>
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-0.5">
        <div ref={barRef} className="h-full origin-left scale-x-0 bg-signal shadow-[0_0_12px_var(--node-glow)]" />
      </div>

      <nav aria-label="On this page" className="relative">
        <p className="font-mono text-micro tracking-[0.18em] text-muted-foreground uppercase">On This Page</p>
        <div className="relative mt-4">
          <span aria-hidden="true" className="absolute top-0 bottom-0 left-[5px] w-px bg-border" />
          <span
            ref={markerRef}
            aria-hidden="true"
            className="absolute top-0 left-0 size-3 rounded-full border border-line bg-background opacity-0 shadow-[0_0_10px_2px_var(--node-glow)] transition-transform duration-500 ease-soft"
          >
            <span className="absolute inset-[3px] rounded-full bg-foreground" />
          </span>
          <ol ref={listRef} className="grid gap-0.5 text-caption">
            {items.map((item, index) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  data-id={item.id}
                  aria-current={active === item.id ? "location" : undefined}
                  className={cn(
                    "flex gap-3 py-1 pl-6 transition-colors duration-300",
                    active === item.id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="font-mono text-micro leading-[inherit] tabular-nums opacity-70">{String(index + 1).padStart(2, "0")}</span>
                  {item.title}
                </a>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-5 flex items-center gap-3 pl-6 text-micro text-muted-foreground tabular-nums">
          <span className="h-px flex-1 bg-border">
            <span className="block h-px bg-signal transition-[width] duration-300" style={{ width: `${percent}%` }} />
          </span>
          {percent}% read
        </p>
      </nav>
    </>
  );
}
