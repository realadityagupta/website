import { Suspense } from "react";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import { CourseForm } from "@/components/admin/course-form";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/field";
import { Accent } from "@/components/ui/section";
import { requireAdmin } from "@/lib/auth/admin";
import { createCourse } from "@/modules/courses/actions";

export const metadata: Metadata = { title: "New Course" };

async function NewCoursePageContent() {
  await requireAdmin();
  return (
    <>
      <PageHeader icon="plus"
        eyebrow="New Course"
        back={{ href: "/admin/courses", label: "All courses" }}
        title={
          <>
            Start a <Accent>Course</Accent>
          </>
        }
        description="It's saved as a draft. You'll add the thumbnail, sections and lessons next."
      />
      <Card className="max-w-3xl">
        <CourseForm action={createCourse} submitLabel="Create Draft" />
      </Card>
    </>
  );
}

// Reads the session and database at request time, so it streams behind its own
// boundary. Navigating between admin pages then shows the skeleton instantly.
export default function NewCoursePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewCoursePageContent />
    </Suspense>
  );
}
