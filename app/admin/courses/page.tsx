import { Suspense } from "react";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import { CourseTable } from "@/components/admin/course-table";
import { PageHeader } from "@/components/admin/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/field";
import { Accent } from "@/components/ui/section";
import { requireAdmin } from "@/lib/auth/admin";
import { listCoursesForAdmin } from "@/modules/courses/queries";

export const metadata: Metadata = { title: "Courses" };

async function AdminCoursesPageContent() {
  await requireAdmin();
  const courses = await listCoursesForAdmin();

  return (
    <>
      <PageHeader icon="library"
        eyebrow="Catalog"
        title={
          <>
            All <Accent>Courses</Accent>
          </>
        }
        description={`${courses.length} ${courses.length === 1 ? "course" : "courses"}, newest changes first.`}
        actions={<ButtonLink href="/admin/courses/new">New Course</ButtonLink>}
      />
      {courses.length > 0 ? (
        <CourseTable courses={courses} />
      ) : (
        <Card className="py-12 text-center">
          <p className="text-heading">No courses yet</p>
          <ButtonLink href="/admin/courses/new" className="mt-6">
            Create a Course
          </ButtonLink>
        </Card>
      )}
    </>
  );
}

// Reads the session and database at request time, so it streams behind its own
// boundary. Navigating between admin pages then shows the skeleton instantly.
export default function AdminCoursesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminCoursesPageContent />
    </Suspense>
  );
}
