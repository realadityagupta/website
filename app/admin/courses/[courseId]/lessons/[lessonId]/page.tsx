import { Suspense } from "react";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteLessonButton } from "@/components/admin/delete-lesson-button";
import { LessonAiPanel } from "@/components/admin/lesson-ai-panel";
import { LessonForm } from "@/components/admin/lesson-form";
import { MediaUpload } from "@/components/admin/media-upload";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth/admin";
import { imagekitEnv } from "@/lib/media/imagekit";
import { updateLesson } from "@/modules/courses/actions";
import { getLessonForAdmin } from "@/modules/courses/queries";

export const metadata: Metadata = { title: "Edit Lesson" };
// Generating a long lesson's summary (a server action on this page) makes several AI calls.
export const maxDuration = 300;

async function EditLessonPageContent({ params }: PageProps<"/admin/courses/[courseId]/lessons/[lessonId]">) {
  await requireAdmin();
  const { courseId, lessonId } = await params;
  const lesson = await getLessonForAdmin(courseId, lessonId);
  if (!lesson) notFound();

  return (
    <>
      <PageHeader icon="list"
        eyebrow={lesson.sectionTitle}
        back={{ href: `/admin/courses/${courseId}`, label: lesson.courseTitle }}
        title={lesson.title}
        actions={<DeleteLessonButton lessonId={lesson.id} />}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Card className="min-w-0">
          <LessonForm
            action={updateLesson.bind(null, lesson.id)}
            initial={{
              title: lesson.title,
              slug: lesson.slug,
              summary: lesson.summary,
              content: lesson.content,
              isFreePreview: lesson.isFreePreview,
            }}
          />
        </Card>
        <aside className="grid gap-6 xl:sticky xl:top-8 xl:self-start">
          <Card>
            <h2 className="mb-1 text-caption font-medium">Video</h2>
            <p className="mb-4 text-micro text-muted-foreground">
              Private in ImageKit. Students get a signed link only after their access is checked.
            </p>
            <MediaUpload
              target={{ kind: "lessonVideo", courseId, lessonId: lesson.id }}
              previewUrl={lesson.videoPreviewUrl}
              enabled={imagekitEnv() !== null}
            />
          </Card>
          <LessonAiPanel lessonId={lesson.id} />
        </aside>
      </div>
    </>
  );
}

// Reads the session and database at request time, so it streams behind its own
// boundary. Navigating between admin pages then shows the skeleton instantly.
export default function EditLessonPage(props: PageProps<"/admin/courses/[courseId]/lessons/[lessonId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditLessonPageContent {...props} />
    </Suspense>
  );
}
