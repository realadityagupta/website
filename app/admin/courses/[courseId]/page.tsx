import { Suspense } from "react";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseForm } from "@/components/admin/course-form";
import { CurriculumEditor } from "@/components/admin/curriculum-editor";
import { MediaUpload } from "@/components/admin/media-upload";
import { PageHeader } from "@/components/admin/page-header";
import { StatusPanel } from "@/components/admin/status-panel";
import { Card } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth/admin";
import { imagekitEnv } from "@/lib/media/imagekit";
import { updateCourse } from "@/modules/courses/actions";
import { getCourseForAdmin } from "@/modules/courses/queries";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const metadata: Metadata = { title: "Edit Course" };

async function EditCoursePageContent({ params }: PageProps<"/admin/courses/[courseId]">) {
  await requireAdmin();
  const { courseId } = await params;
  const course = await getCourseForAdmin(courseId);
  if (!course) notFound();

  return (
    <>
      <PageHeader icon="pencil"
        eyebrow="Edit Course"
        back={{ href: "/admin/courses", label: "All courses" }}
        title={course.title}
        description={`${plural(course.sections.length, "section")} · ${plural(course.lessonCount, "lesson")}`}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <h2 className="mb-5 text-heading">Details</h2>
            <CourseForm
              action={updateCourse.bind(null, course.id)}
              submitLabel="Save Changes"
              initial={{
                title: course.title,
                slug: course.slug,
                outcome: course.outcome,
                description: course.description,
                topic: course.topic,
                level: course.level,
                priceCents: course.priceCents,
              }}
            />
          </Card>

          <section>
            <h2 className="mb-1 text-heading">Curriculum</h2>
            <p className="mb-5 text-caption text-muted-foreground">
              Sections group lessons. Use the arrows to reorder them.
            </p>
            <CurriculumEditor courseId={course.id} sections={course.sections} />
          </section>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-8 xl:self-start">
          <StatusPanel
            courseId={course.id}
            status={course.status}
            everPublished={course.firstPublishedAt !== null}
            polar={{ status: course.polarSyncStatus, error: course.polarSyncError }}
            checklist={[
              { label: "Thumbnail uploaded", done: course.thumbnailAssetId !== null },
              { label: "Outcome written", done: course.outcome.length > 0 },
              { label: "At least one lesson", done: course.lessonCount > 0 },
              { label: "Synced with Polar (paid courses)", done: course.polarSyncStatus === "SYNCED" || course.polarSyncStatus === "NOT_REQUIRED" },
            ]}
          />
          <Card>
            <h2 className="mb-4 text-caption font-medium">Thumbnail</h2>
            <MediaUpload
              target={{ kind: "courseThumbnail", courseId: course.id }}
              previewUrl={course.thumbnailUrl}
              enabled={imagekitEnv() !== null}
            />
          </Card>
        </aside>
      </div>
    </>
  );
}

// Reads the session and database at request time, so it streams behind its own
// boundary. Navigating between admin pages then shows the skeleton instantly.
export default function EditCoursePage(props: PageProps<"/admin/courses/[courseId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditCoursePageContent {...props} />
    </Suspense>
  );
}
