import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { formatPrice, levelLabels, statusLabels } from "@/modules/courses/validation";
import type { listCoursesForAdmin } from "@/modules/courses/queries";

type Row = Awaited<ReturnType<typeof listCoursesForAdmin>>[number];

const updated = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const columns: Column<Row>[] = [
  {
    header: "Course",
    cell: (course) => (
      <Link href={`/admin/courses/${course.id}`} className="flex items-center gap-3 py-2 hover:underline">
        <span className="relative hidden aspect-video w-20 shrink-0 overflow-hidden rounded-md border border-border bg-muted sm:block">
          {course.thumbnailUrl && (
            <Image src={course.thumbnailUrl} alt="" fill sizes="80px" unoptimized className="object-cover" />
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium">{course.title}</span>
          <span className="block text-micro text-muted-foreground">{levelLabels[course.level]}</span>
        </span>
      </Link>
    ),
  },
  {
    header: "Status",
    className: "w-32",
    cell: (course) => (
      <Badge tone={course.status === "PUBLISHED" ? "signal" : course.status === "ARCHIVED" ? "outline" : "muted"}>
        {statusLabels[course.status]}
      </Badge>
    ),
  },
  { header: "Lessons", className: "hidden w-24 md:table-cell", cell: (course) => course.lessonCount },
  { header: "Price", className: "hidden w-24 md:table-cell", cell: (course) => formatPrice(course.priceCents) },
  {
    header: "Updated",
    className: "hidden w-36 lg:table-cell",
    cell: (course) => <span className="text-muted-foreground">{updated.format(course.updatedAt)}</span>,
  },
];

export function CourseTable({ courses }: { courses: Row[] }) {
  return <DataTable caption="Courses" columns={columns} rows={courses} rowKey={(course) => course.id} />;
}
