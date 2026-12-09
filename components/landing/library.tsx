"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { CourseThumb } from "@/components/catalog/course-thumb";
import { ButtonLink } from "@/components/ui/button";
import { Reveal, trackSpotlight } from "@/components/ui/motion";
import { SignalSquare } from "@/components/ui/section";
import type { CatalogCourse } from "@/content/catalog";
import { cn } from "@/lib/utils";

export type LibraryItem = {
  course: CatalogCourse;
  progress: { ratio: number; started: boolean; next: { slug: string; title: string } | null } | null;
};

/** A ring that fills to `ratio` once its card has revealed. */
function ProgressRing({ ratio }: { ratio: number }) {
  const percent = Math.round(ratio * 100);
  return (
    <span className="relative grid size-11 shrink-0 place-items-center" role="img" aria-label={`${percent}% complete`}>
      <svg viewBox="0 0 36 36" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
        <circle cx="18" cy="18" r="15.5" pathLength={100} className="fill-none stroke-muted stroke-[3]" />
        <circle
          cx="18"
          cy="18"
          r="15.5"
          pathLength={100}
          strokeDasharray="100"
          style={{ "--fill": 100 - percent } as CSSProperties}
          className="fill-none stroke-signal stroke-[3] [stroke-dashoffset:100] [stroke-linecap:round] transition-[stroke-dashoffset] delay-300 duration-1000 ease-soft group-data-revealed/reveal:[stroke-dashoffset:var(--fill)]"
        />
      </svg>
      <span className="text-[0.625rem] font-medium tabular-nums">{percent}%</span>
    </span>
  );
}

function LibraryCard({ item, index }: { item: LibraryItem; index: number }) {
  const { course, progress } = item;
  const ratio = progress?.ratio ?? 0;
  const href = progress?.next ? `/courses/${course.slug}/lessons/${progress.next.slug}` : `/courses/${course.slug}`;
  const label = ratio >= 1 ? "Review" : progress?.started ? "Continue" : "Start";
  const status = ratio >= 1 ? "Completed. Every lesson done." : progress?.next ? `${progress.started ? "Next" : "First"}: ${progress.next.title}` : "Lessons coming soon";

  return (
    <Reveal delay={(index % 4) * 90} className="group/reveal h-full">
      <article
        onPointerMove={trackSpotlight}
        className="group/card surface-card spotlight flex h-full items-center gap-4 rounded-2xl p-3 pr-5 hover:border-line"
      >
        <Link href={href} aria-label={`${label} ${course.title}`} className="relative w-28 shrink-0 overflow-hidden rounded-xl sm:w-36">
          <CourseThumb course={course} lit={index % 2 === 0 ? "left" : "right"} />
          <span
            aria-hidden="true"
            className="absolute inset-0 grid place-items-center bg-black/25 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
          >
            <span className="grid size-9 place-items-center rounded-full bg-mint-50 text-mint-900">
              <svg viewBox="0 0 16 16" className="ml-0.5 size-3.5 fill-current">
                <path d="M4.5 3v10l8-5z" />
              </svg>
            </span>
          </span>
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-mono text-micro tracking-[0.16em] text-muted-foreground uppercase">
                {course.topic} · {course.level}
              </p>
              <h3 className="mt-1 truncate text-lead font-medium tracking-tight">{course.title}</h3>
            </div>
            <ProgressRing ratio={ratio} />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-micro text-muted-foreground">{status}</p>
            <ButtonLink href={href} size="sm" className="shrink-0 gap-1.5 pr-3.5">
              {label}
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[1.6] transition-transform duration-300 ease-soft group-hover/card:translate-x-0.5">
                <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" />
              </svg>
            </ButtonLink>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

/** The signed-in learner's courses, above the catalog: where to pick up, at a glance. */
export function Library({ items, plan }: { items: LibraryItem[]; plan: "Lifetime" | "All-Access" | null }) {
  if (items.length === 0) return null;
  const scrolls = items.length > 4;
  return (
    <section aria-labelledby="library-heading" className="mt-10">
      <div className="flex items-center justify-between gap-4">
        <h3 id="library-heading" className="flex items-center gap-3 font-mono text-micro tracking-[0.18em] text-muted-foreground uppercase">
          <SignalSquare className="size-2" />
          Your Library
          {plan && <span className="rounded-full bg-signal px-2 py-0.5 tracking-normal text-background normal-case">{plan}</span>}
        </h3>
        <p className="text-micro text-muted-foreground">
          {items.length} {items.length === 1 ? "course" : "courses"}
        </p>
      </div>
      <div
        className={cn(
          "mt-4",
          scrolls
            ? "-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pt-1 pb-3 *:w-[min(32rem,85vw)] *:shrink-0 *:snap-start"
            : "grid gap-4 lg:grid-cols-2",
        )}
      >
        {items.map((item, index) => (
          <LibraryCard key={item.course.id} item={item} index={index} />
        ))}
      </div>
    </section>
  );
}
