import Link from "next/link";
import { CourseThumb } from "@/components/catalog/course-thumb";
import { ButtonLink } from "@/components/ui/button";
import { Avatar } from "@/components/ui/testimonial-card";
import { formatLength, type CatalogCourse } from "@/content/catalog";

/** Dollars to a label: 0 -> "Free", 25 -> "$25", 19.99 -> "$19.99", 24.5 -> "$24.50". */
export function formatPrice(price: number) {
  if (price === 0) return "Free";
  return `$${Number.isInteger(price) ? price : price.toFixed(2)}`;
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
  const previewHref = `${courseHref}#preview`;
  const isFree = course.price === 0;

  return (
    <article className="group/card flex flex-col overflow-hidden rounded-[10px] border border-border bg-card transition-colors duration-300 ease-soft hover:border-line">
      <div className="relative">
        <Link href={courseHref} aria-label={course.title}>
          <CourseThumb course={course} lit={index % 2 === 0 ? "left" : "right"} />
          <span
            aria-hidden="true"
            className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-mint-50 text-mint-900 opacity-0 transition duration-300 ease-soft group-hover/card:opacity-100"
          >
            <svg viewBox="0 0 16 16" className="ml-0.5 size-5 fill-current">
              <path d="M4 2.5v11l9-5.5z" />
            </svg>
          </span>
        </Link>

        {course.urgency && (
          <span className="absolute top-3 left-3 rounded-full bg-mint-50 px-2.5 py-1 text-micro font-medium text-mint-900">
            {course.urgency}
          </span>
        )}
        <label
          data-theme="dark"
          className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full border border-border bg-mint-950/80 px-2.5 py-1 text-micro text-foreground backdrop-blur-md"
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
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-heading">
          <Link href={courseHref} className="hover:underline">
            {course.title}
          </Link>
        </h3>
        <p className="mt-2 text-caption text-muted-foreground">{course.outcome}</p>

        <div className="mt-4 flex items-center justify-between gap-3">
          {course.rating && (
            <p className="flex items-center gap-1.5 text-caption">
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-signal">
                <path d="m8 1 2.2 4.6 5 .7-3.6 3.5.9 5L8 12.4l-4.5 2.4.9-5L.8 6.3l5-.7z" />
              </svg>
              <span className="font-medium">{course.rating.score.toFixed(1)}</span>
              <span className="text-muted-foreground">
                ({course.rating.count.toLocaleString("en-US")} reviews)
              </span>
            </p>
          )}
          <div className="flex shrink-0 -space-x-2">
            {course.studentAvatars.map((avatar) => (
              <Avatar key={avatar} src={avatar} name="" size={26} className="border-2 border-card" />
            ))}
          </div>
        </div>

        <p className="mt-3 text-micro text-muted-foreground">
          {formatLength(course.hours)} &bull; {course.lessons} {course.lessons === 1 ? "lesson" : "lessons"} &bull; {course.level} &bull;{" "}
          {course.format}
        </p>

        {course.instructor && (
          <div className="mt-4 flex items-center gap-2.5 border-t border-border pt-4">
            <Avatar src={course.instructor.avatar} name={course.instructor.name} size={32} />
            <p className="min-w-0 text-micro">
              <span className="block font-medium">{course.instructor.name}</span>
              <span className="block text-muted-foreground">{course.instructor.bio}</span>
            </p>
          </div>
        )}

        <div className="mt-auto pt-5">
          <p className="flex items-baseline gap-2">
            <span className="text-[1.75rem] leading-none tracking-[-0.04em]">
              {formatPrice(course.price)}
            </span>
            {course.originalPrice && (
              <s className="text-caption text-muted-foreground">${course.originalPrice}</s>
            )}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <ButtonLink href={previewHref} variant="outline" size="sm">
              Free Preview
            </ButtonLink>
            <ButtonLink href={courseHref} size="sm">
              {isFree ? "Start Free" : "Enroll Now"}
            </ButtonLink>
          </div>
          {!isFree && course.guarantee && (
            <p className="mt-3 flex items-center justify-center gap-1.5 text-micro text-muted-foreground">
              <svg
                viewBox="0 0 16 16"
                aria-hidden="true"
                className="size-3 fill-none stroke-signal stroke-[1.5]"
              >
                <path d="M8 1.5 2.5 3.5v4c0 3.4 2.3 5.8 5.5 7 3.2-1.2 5.5-3.6 5.5-7v-4zM5.5 8 7.3 9.8 10.7 6" />
              </svg>
              {course.guarantee}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
