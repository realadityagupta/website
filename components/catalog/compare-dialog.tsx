"use client";

import type { ReactNode, RefObject } from "react";
import { formatPrice } from "@/components/catalog/course-card";
import { ButtonLink } from "@/components/ui/button";
import { formatLength, type CatalogCourse } from "@/content/catalog";

const rows: { label: string; value: (course: CatalogCourse) => ReactNode }[] = [
  { label: "Outcome", value: (c) => c.outcome },
  { label: "Price", value: (c) => formatPrice(c.price) },
  { label: "Rating", value: (c) => (c.rating ? `${c.rating.score.toFixed(1)} of 5` : "None yet") },
  { label: "Length", value: (c) => formatLength(c.hours) },
  { label: "Lessons", value: (c) => c.lessons },
  { label: "Level", value: (c) => c.level },
  { label: "Format", value: (c) => c.format },
  { label: "Topic", value: (c) => c.topic },
];

/** Side-by-side comparison in a native modal, which handles focus and Escape. */
export function CompareDialog({
  dialogRef,
  courses,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  courses: CatalogCourse[];
}) {
  return (
    <dialog
      ref={dialogRef}
      aria-label="Compare courses"
      onClick={(event) => {
        // A click on the dialog element itself is a click on the backdrop.
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="m-auto w-[min(62rem,calc(100vw-2rem))] rounded-[10px] border border-input bg-card p-0 text-card-foreground backdrop:bg-black/65 backdrop:backdrop-blur-sm"
    >
      <div className="p-5 md:p-8">
        <div className="flex items-center justify-between">
          <h3 className="text-heading">Compare Courses</h3>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="text-caption text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Close
          </button>
        </div>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[36rem] table-fixed border-collapse text-caption">
            <thead>
              <tr>
                <td className="w-24" />
                {courses.map((course) => (
                  <th key={course.id} scope="col" className="px-3 pb-4 text-left align-top text-lead font-normal tracking-tight">
                    {course.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-t border-border">
                  <th scope="row" className="py-3 pr-3 text-left align-top font-normal text-muted-foreground">
                    {row.label}
                  </th>
                  {courses.map((course) => (
                    <td key={course.id} className="px-3 py-3 align-top">
                      {row.value(course)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-border">
                <td />
                {courses.map((course) => (
                  <td key={course.id} className="px-3 pt-4">
                    <ButtonLink href={`/courses/${course.slug}`} size="sm">
                      {course.access ? "Start Learning" : course.price === 0 ? "Start Free" : "View Course"}
                    </ButtonLink>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </dialog>
  );
}
