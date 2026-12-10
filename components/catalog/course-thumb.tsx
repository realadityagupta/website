import Image from "next/image";
import type { CatalogCourse } from "@/content/catalog";
import { cn } from "@/lib/utils";

/** The card image: a real thumbnail if there is one, else themed artwork. */
export function CourseThumb({
  course,
  lit,
  eager = false,
}: {
  course: Pick<CatalogCourse, "thumbnailUrl" | "glyph">;
  lit: "left" | "right";
  /** Load at once: for the course page, where the thumbnail is the largest thing on screen. */
  eager?: boolean;
}) {
  return (
    <div
      data-theme="dark"
      className={cn(
        "grain relative aspect-video overflow-hidden",
        lit === "left" ? "field-corner-left" : "field-corner-right",
      )}
    >
      {course.thumbnailUrl ? (
        <Image
          src={course.thumbnailUrl}
          alt=""
          fill
          sizes="(min-width: 1280px) 320px, (min-width: 768px) 50vw, 100vw"
          loading={eager ? "eager" : "lazy"}
          className="object-cover transition-transform duration-700 ease-soft group-hover/card:scale-[1.04]"
        />
      ) : (
        <>
          <svg
            viewBox="0 0 320 180"
            fill="none"
            stroke="var(--line)"
            aria-hidden="true"
            className="absolute inset-0 size-full"
          >
            {[150, 112, 74, 40].map((r) => (
              <circle key={r} cx="160" cy="90" r={r} />
            ))}
            <path d="M0 90h320M160 0v180" opacity="0.6" />
          </svg>
          <span
            aria-hidden="true"
            className="absolute inset-0 grid place-items-center font-accent text-[3.75rem] leading-none text-on-page-accent italic transition-transform duration-500 ease-soft group-hover/card:scale-110"
          >
            {course.glyph}
          </span>
        </>
      )}
    </div>
  );
}
