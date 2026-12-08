import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db/client";
import { courses, lessonProgress, lessons, mediaAssets, sections } from "@/db/schema";
import { isAdmin } from "@/lib/auth/admin-access";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/user";
import { decideLessonAccess, type LessonAccess } from "@/modules/access/lesson-access";
import { idSchema } from "@/modules/courses/validation";

// Per-viewer reads. Never cached: they depend on who is asking.

/**
 * Whether the user holds an entitlement for this course. Payments and the
 * entitlements table (Plan.md, Phase 4) don't exist yet, so nobody owns a
 * course and only admins and free previews unlock lessons. Replace this body
 * when entitlements land; every caller already goes through it.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept so callers already pass what entitlements will need
export async function ownsCourse(_userId: string, _courseId: string): Promise<boolean> {
  return false;
}

export type Viewer = { user: CurrentUser | null; isAdmin: boolean };

/** Deduplicated per request, so several components can ask without re-reading the session. */
export const getViewer = cache(async (): Promise<Viewer> => {
  const user = await getCurrentUser();
  return { user, isAdmin: user ? isAdmin(user) : false };
});

/** The checks the video signer and progress API need for one lesson. */
export async function getLessonAccess(viewer: Viewer, lessonId: string) {
  if (!idSchema.safeParse(lessonId).success) return null;
  const [row] = await db
    .select({
      lessonId: lessons.id,
      courseId: lessons.courseId,
      isFreePreview: lessons.isFreePreview,
      durationSeconds: lessons.durationSeconds,
      courseStatus: courses.status,
      filePath: mediaAssets.filePath,
    })
    .from(lessons)
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .leftJoin(mediaAssets, eq(mediaAssets.id, lessons.videoAssetId))
    .where(eq(lessons.id, lessonId));
  if (!row) return null;
  const owns = viewer.user ? await ownsCourse(viewer.user.id, row.courseId) : false;
  const access = decideLessonAccess({ isAdmin: viewer.isAdmin, courseStatus: row.courseStatus, isFreePreview: row.isFreePreview, ownsCourse: owns });
  return { ...row, access };
}

export type ProgressEntry = { positionSeconds: number; completed: boolean };

export const getProgressMap = cache(async (userId: string, courseId: string): Promise<Map<string, ProgressEntry>> => {
  const rows = await db
    .select({ lessonId: lessonProgress.lessonId, positionSeconds: lessonProgress.positionSeconds, completedAt: lessonProgress.completedAt })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.courseId, courseId)));
  return new Map(rows.map((row) => [row.lessonId, { positionSeconds: row.positionSeconds, completed: row.completedAt !== null }]));
});

/** Everything the lesson player page needs, or null when the course isn't visible to this viewer. */
export async function getLessonPage(courseSlug: string, lessonSlug: string, viewer: Viewer) {
  const [course] = await db.select().from(courses).where(eq(courses.slug, courseSlug));
  if (!course || (course.status === "DRAFT" && !viewer.isAdmin)) return null;

  const [sectionRows, lessonRows] = await Promise.all([
    db.select().from(sections).where(eq(sections.courseId, course.id)).orderBy(asc(sections.position)),
    db
      // Sidebar columns only. Notes are fetched for the current lesson alone, below.
      .select({
        lesson: {
          id: lessons.id,
          slug: lessons.slug,
          title: lessons.title,
          summary: lessons.summary,
          sectionId: lessons.sectionId,
          isFreePreview: lessons.isFreePreview,
          durationSeconds: lessons.durationSeconds,
        },
        videoUrl: mediaAssets.url,
      })
      .from(lessons)
      .leftJoin(mediaAssets, eq(mediaAssets.id, lessons.videoAssetId))
      .where(eq(lessons.courseId, course.id))
      .orderBy(asc(lessons.position)),
  ]);

  const owns = viewer.user ? await ownsCourse(viewer.user.id, course.id) : false;
  const progress = viewer.user ? await getProgressMap(viewer.user.id, course.id) : new Map<string, ProgressEntry>();

  // Curriculum order: by section, then lesson position.
  const ordered = sectionRows.flatMap((section) =>
    lessonRows
      .filter((row) => row.lesson.sectionId === section.id)
      .map((row) => {
        const access: LessonAccess = decideLessonAccess({
          isAdmin: viewer.isAdmin,
          courseStatus: course.status,
          isFreePreview: row.lesson.isFreePreview,
          ownsCourse: owns,
        });
        return {
          id: row.lesson.id,
          slug: row.lesson.slug,
          title: row.lesson.title,
          summary: row.lesson.summary,
          isFreePreview: row.lesson.isFreePreview,
          durationSeconds: row.lesson.durationSeconds,
          videoUrl: row.videoUrl,
          sectionId: section.id,
          sectionTitle: section.title,
          access,
          progress: progress.get(row.lesson.id) ?? null,
        };
      }),
  );

  const index = ordered.findIndex((lesson) => lesson.slug === lessonSlug);
  if (index === -1) return null;
  const current = ordered[index];
  if (current.access.reason === "unavailable") return null;

  // Locked lessons never load their notes at all.
  const [notes] = current.access.allowed
    ? await db.select({ content: lessons.content }).from(lessons).where(eq(lessons.id, current.id))
    : [];

  return {
    course: { id: course.id, slug: course.slug, title: course.title, status: course.status },
    lesson: { ...current, content: notes?.content ?? "" },
    previous: ordered[index - 1] ?? null,
    next: ordered[index + 1] ?? null,
    sections: sectionRows.map((section) => ({
      id: section.id,
      title: section.title,
      lessons: ordered.filter((lesson) => lesson.sectionId === section.id),
    })),
    completedCount: ordered.filter((lesson) => lesson.progress?.completed).length,
    totalCount: ordered.length,
    signedIn: viewer.user !== null,
  };
}

export type LessonPageData = NonNullable<Awaited<ReturnType<typeof getLessonPage>>>;
