import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/field";
import { decideLessonAccess } from "@/modules/access/lesson-access";
import type { CourseDetail } from "@/modules/courses/public-queries";
import { getProgressMap, getViewer, ownsCourse, type ProgressEntry } from "@/modules/learning/queries";
import { Curriculum, ProgressBar, type CurriculumSection } from "@/components/course/curriculum";

// The per-viewer layer of the course page. The course itself is cached and
// shared; these parts read the session, so each sits inside <Suspense>.

type Lesson = CourseDetail["sections"][number]["lessons"][number];

const lessonHref = (course: CourseDetail, lesson: Lesson) =>
  lesson.slug ? `/courses/${course.slug}/lessons/${lesson.slug}` : null;

async function loadLearner(course: CourseDetail) {
  const viewer = await getViewer();
  const progress =
    viewer.user && course.id ? await getProgressMap(viewer.user.id, course.id) : new Map<string, ProgressEntry>();
  const owns = Boolean(viewer.user && course.id && (await ownsCourse(viewer.user.id, course.id)));
  const canOpen = (lesson: Lesson) =>
    !course.isSample &&
    decideLessonAccess({
      isAdmin: viewer.isAdmin,
      courseStatus: course.status,
      isFreePreview: lesson.isFreePreview,
      isFreeCourse: course.price === 0,
      ownsCourse: owns,
    }).allowed;
  const lessons = course.sections.flatMap((section) => section.lessons);
  const completed = lessons.filter((lesson) => lesson.id && progress.get(lesson.id)?.completed).length;
  return { viewer, progress, canOpen, lessons, completed, owns };
}

/** Builds the outline without any viewer data: the instant fallback. */
export function staticCurriculum(course: CourseDetail): CurriculumSection[] {
  return course.sections.map((section, sectionIndex) => ({
    key: `${sectionIndex}-${section.title}`,
    title: section.title,
    lessons: section.lessons.map((lesson, lessonIndex) => ({
      key: lesson.id ?? `${sectionIndex}-${lessonIndex}`,
      title: lesson.title,
      summary: lesson.summary,
      durationSeconds: lesson.durationSeconds,
      isFreePreview: lesson.isFreePreview,
      href: null,
      locked: !lesson.isFreePreview,
      completed: false,
    })),
  }));
}

export async function LearnerCurriculum({ course }: { course: CourseDetail }) {
  const { progress, canOpen } = await loadLearner(course);
  const sections: CurriculumSection[] = course.sections.map((section, sectionIndex) => ({
    key: `${sectionIndex}-${section.title}`,
    title: section.title,
    lessons: section.lessons.map((lesson, lessonIndex) => {
      const open = canOpen(lesson);
      return {
        key: lesson.id ?? `${sectionIndex}-${lessonIndex}`,
        title: lesson.title,
        summary: lesson.summary,
        durationSeconds: lesson.durationSeconds,
        isFreePreview: lesson.isFreePreview,
        href: open ? lessonHref(course, lesson) : null,
        locked: !open,
        completed: Boolean(lesson.id && progress.get(lesson.id)?.completed),
      };
    }),
  }));
  return <Curriculum sections={sections} />;
}

/** The checkout for one course. Signed-out visitors are sent to sign in first, then come back. */
export const courseCheckoutHref = (slug: string) => `/checkout?kind=course&course=${encodeURIComponent(slug)}`;

/** The buttons in the course card adapt: continue, start, buy, or preview first. */
export async function LearnerActions({ course }: { course: CourseDetail }) {
  const { viewer, progress, canOpen, lessons, owns } = await loadLearner(course);
  const open = lessons.filter(canOpen);
  const resume = open.find((lesson) => lesson.id && progress.has(lesson.id) && !progress.get(lesson.id)?.completed) ??
    (progress.size > 0 ? open.find((lesson) => lesson.id && !progress.get(lesson.id)?.completed) : undefined);
  const firstPreview = open.find((lesson) => lesson.isFreePreview);

  const hasFullAccess = owns || viewer.isAdmin || course.price === 0;
  const start = open[0];
  return (
    <div className="grid gap-2.5">
      {resume ? (
        <ButtonLink href={lessonHref(course, resume)!}>Continue Learning</ButtonLink>
      ) : hasFullAccess && start ? (
        <ButtonLink href={lessonHref(course, start)!}>
          {course.price === 0 && !owns ? "Start Free" : viewer.isAdmin && !owns ? "Open Course (Admin)" : "Start Learning"}
        </ButtonLink>
      ) : course.isSample ? (
        // Sample listings have nothing to sell; point at the real options.
        <ButtonLink href="/#licenses">See Licenses</ButtonLink>
      ) : (
        <ButtonLink href={courseCheckoutHref(course.slug)} prefetch={false}>
          Buy Course
        </ButtonLink>
      )}
      {owns && <p className="text-center text-micro text-signal">You own this course.</p>}
      {!hasFullAccess && !course.isSample && (
        <ButtonLink href="/checkout?kind=monthly" prefetch={false} variant="link" className="justify-center">
          Or get every course with All-Access
        </ButtonLink>
      )}
      {!hasFullAccess && firstPreview ? (
        <ButtonLink href={lessonHref(course, firstPreview)!} variant="outline">
          Start Free Preview
        </ButtonLink>
      ) : (
        <ButtonLink href="#curriculum" variant="outline">
          See the Curriculum
        </ButtonLink>
      )}
    </div>
  );
}

/** Shown only to signed-in learners who have started the course. */
export async function LearnerProgress({ course }: { course: CourseDetail }) {
  const { viewer, progress, canOpen, lessons, completed } = await loadLearner(course);
  if (!viewer.user || progress.size === 0 || lessons.length === 0) return null;
  const next = lessons.find((lesson) => canOpen(lesson) && lesson.id && !progress.get(lesson.id)?.completed);
  const share = completed / lessons.length;

  return (
    <div className="frame">
      <Card className="flex flex-col gap-5 rounded-2xl bg-card shadow-(--shadow-card) md:flex-row md:items-center">
        <div className="flex-1">
          <p className="text-caption font-medium">Your Progress</p>
          <p className="mt-1 text-micro text-muted-foreground">
            {completed} of {lessons.length} lessons complete · {Math.round(share * 100)}%
          </p>
          <div className="mt-3 max-w-md">
            <ProgressBar value={share} label="Course progress" />
          </div>
        </div>
        {next?.slug && (
          <ButtonLink href={`/courses/${course.slug}/lessons/${next.slug}`}>
            {completed === 0 ? "Start Learning" : "Continue: "}
            {completed > 0 && <span className="max-w-48 truncate">{next.title}</span>}
          </ButtonLink>
        )}
      </Card>
    </div>
  );
}
