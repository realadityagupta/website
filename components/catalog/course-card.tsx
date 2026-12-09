import Link from "next/link";
import { CourseThumb } from "@/components/catalog/course-thumb";
import { TopicIcon } from "@/components/catalog/topic-icon";
import { ButtonLink } from "@/components/ui/button";
import { trackSpotlight } from "@/components/ui/motion";
import { formatLength, type CatalogCourse } from "@/content/catalog";
import { cn } from "@/lib/utils";

/** Dollars to a label: 0 -> "Free", 25 -> "$25", 19.99 -> "$19.99", 24.5 -> "$24.50". */
export function formatPrice(price: number) {
  if (price === 0) return "Free";
  return `$${Number.isInteger(price) ? price : price.toFixed(2)}`;
}

/** Shown on hover where there is hover; always shown on touch screens. */
const onHover = "opacity-0 transition-opacity duration-300 group-hover/card:opacity-100 group-focus-within/card:opacity-100 [@media(hover:none)]:opacity-100";

function MetaIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[1.4]" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/** The single action a card offers, depending on what the visitor has. */
function primaryAction(course: CatalogCourse, courseHref: string) {
  if (course.progress?.started && (course.access || course.price === 0)) return { href: courseHref, label: "Continue" };
  if (course.access) return { href: courseHref, label: "Start Learning" };
  if (course.price === 0) return { href: courseHref, label: "Start Free" };
  // Sample listings have nothing to sell; real paid courses go straight to checkout.
  if (course.isSample) return { href: courseHref, label: "View Course" };
  return { href: `/checkout?kind=course&course=${encodeURIComponent(course.slug)}`, label: "Buy Course" };
}

export function CourseCard({
  course,
  index,
  compared,
  compareDisabled,
  onToggleCompare,
}: {
  course: CatalogCourse;
  index: number;
  compared: boolean;
  compareDisabled: boolean;
  onToggleCompare: () => void;
}) {
  const courseHref = `/courses/${course.slug}`;
  const action = primaryAction(course, courseHref);
  const hasAccess = Boolean(course.access);
  const percent = Math.round((course.progress?.ratio ?? 0) * 100);
  const meta = [
    { key: "lessons", d: "M3 4h10M3 8h10M3 12h6", text: `${course.lessons} ${course.lessons === 1 ? "lesson" : "lessons"}` },
    course.hours > 0 && { key: "length", d: "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM8 5v3l2 1.5", text: formatLength(course.hours) },
  ].filter(Boolean) as { key: string; d: string; text: string }[];

  return (
    <article
      onPointerMove={trackSpotlight}
      className="group/card surface-card spotlight flex h-full flex-col overflow-hidden rounded-2xl hover:border-line"
    >
      <div className="relative overflow-hidden">
        <Link href={courseHref} aria-label={course.title} className="block">
          <CourseThumb course={course} lit={index % 2 === 0 ? "left" : "right"} />
        </Link>
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-black/35 to-transparent" />

        {hasAccess ? (
          <span className="absolute top-3 left-3 rounded-full bg-signal px-2.5 py-1 text-micro font-medium text-background shadow-sm">
            {course.access === "owned" ? "Purchased" : "In Your Plan"}
          </span>
        ) : (
          course.urgency && (
            <span className="absolute top-3 left-3 rounded-full bg-mint-50 px-2.5 py-1 text-micro font-medium text-mint-900">
              {course.urgency}
            </span>
          )
        )}

        <label
          data-theme="dark"
          className={cn(
            "absolute top-3 right-3 flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-mint-950/75 px-2.5 py-1 text-micro text-foreground backdrop-blur-md",
            !compared && onHover,
          )}
        >
          <input
            type="checkbox"
            checked={compared}
            disabled={compareDisabled}
            onChange={onToggleCompare}
            aria-label={`Compare ${course.title}`}
            className="size-3 accent-signal"
          />
          Compare
        </label>

        {!hasAccess && (
          <Link
            href={`${courseHref}#preview`}
            data-theme="dark"
            className={cn(
              "absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full border border-border bg-mint-950/75 py-1 pr-3 pl-2 text-micro text-foreground backdrop-blur-md hover:bg-mint-950",
              onHover,
            )}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 fill-current">
              <path d="M4.5 3v10l8-5z" />
            </svg>
            Free Preview
          </Link>
        )}
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-6 pb-6">
        <span className="-mt-7 mb-4 grid size-14 place-items-center rounded-2xl border border-border bg-card text-signal shadow-(--shadow-card) transition-transform duration-500 ease-soft group-hover/card:-translate-y-1 group-hover/card:rotate-[-6deg]">
          <TopicIcon topic={course.topic} title={course.title} className="size-7" />
        </span>

        <p className="font-mono text-micro tracking-[0.16em] text-muted-foreground uppercase">
          {course.topic} · {course.level}
        </p>
        <h3 className="mt-2 line-clamp-2 min-h-[2lh] text-[1.5rem] leading-[1.15] font-medium tracking-[-0.02em] text-balance">
          <Link href={courseHref} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {course.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 min-h-[2lh] text-caption text-muted-foreground">{course.outcome}</p>

        <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-micro text-muted-foreground">
          {meta.map((item) => (
            <li key={item.key} className="flex items-center gap-1.5">
              <MetaIcon d={item.d} />
              {item.text}
            </li>
          ))}
          {course.rating && (
            <li className="flex items-center gap-1 text-foreground">
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-signal">
                <path d="m8 1 2.2 4.6 5 .7-3.6 3.5.9 5L8 12.4l-4.5 2.4.9-5L.8 6.3l5-.7z" />
              </svg>
              {course.rating.score.toFixed(1)}
              <span className="sr-only">out of 5</span>
            </li>
          )}
        </ul>

        <div aria-hidden="true" className="min-h-6 flex-1" />
        {/* Above the stretched title link, so its controls stay clickable. */}
        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-border pt-5">
          {hasAccess || course.progress?.started ? (
            <div className="min-w-0 flex-1">
              <div className="h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
                <div className="h-full rounded-full bg-signal transition-[width] duration-700 ease-soft" style={{ width: `${percent}%` }} />
              </div>
              <p className="mt-1.5 text-micro text-muted-foreground">{percent > 0 ? `${percent}% complete` : "Not started"}</p>
            </div>
          ) : (
            <p className="flex items-baseline gap-2">
              <span className="text-[1.75rem] leading-none tracking-[-0.04em]">{formatPrice(course.price)}</span>
              {course.originalPrice && <s className="text-caption text-muted-foreground">${course.originalPrice}</s>}
            </p>
          )}
          <ButtonLink href={action.href} size="sm" className="shrink-0 gap-1.5 pr-3.5">
            {action.label}
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[1.6] transition-transform duration-300 ease-soft group-hover/card:translate-x-0.5">
              <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" />
            </svg>
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
