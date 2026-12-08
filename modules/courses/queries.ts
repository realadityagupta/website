import "server-only";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { courses, lessons, mediaAssets, sections } from "@/db/schema";
import { imagekitEnv, imageUrl, signedUrl } from "@/lib/media/imagekit";
import { idSchema } from "@/modules/courses/validation";

// Admin reads are never cached: an admin must always see the latest state.
// Callers must have passed requireAdmin().

function thumbnail(url: string | null, width = 480): string | null {
  if (!url) return null;
  return imagekitEnv() ? imageUrl(url, width) : url;
}

export async function getAdminStats() {
  const [byStatus, [lessonTotal], [mediaTotal]] = await Promise.all([
    db.select({ status: courses.status, total: count() }).from(courses).groupBy(courses.status),
    db.select({ total: count() }).from(lessons),
    db.select({ total: count() }).from(mediaAssets),
  ]);
  const of = (status: string) => byStatus.find((row) => row.status === status)?.total ?? 0;
  return {
    published: of("PUBLISHED"),
    drafts: of("DRAFT"),
    archived: of("ARCHIVED"),
    lessons: lessonTotal?.total ?? 0,
    media: mediaTotal?.total ?? 0,
  };
}

export async function listCoursesForAdmin(limit?: number) {
  const query = db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      status: courses.status,
      level: courses.level,
      priceCents: courses.priceCents,
      updatedAt: courses.updatedAt,
      thumbnailUrl: mediaAssets.url,
      lessonCount: sql<number>`(select count(*)::int from ${lessons} where ${lessons.courseId} = ${courses.id})`,
    })
    .from(courses)
    .leftJoin(mediaAssets, eq(mediaAssets.id, courses.thumbnailAssetId))
    .orderBy(desc(courses.updatedAt));
  const rows = await (limit ? query.limit(limit) : query);
  return rows.map((row) => ({ ...row, thumbnailUrl: thumbnail(row.thumbnailUrl, 160) }));
}

export async function getCourseForAdmin(courseId: string) {
  if (!idSchema.safeParse(courseId).success) return null;
  const [row] = await db
    .select({ course: courses, thumbnailUrl: mediaAssets.url })
    .from(courses)
    .leftJoin(mediaAssets, eq(mediaAssets.id, courses.thumbnailAssetId))
    .where(eq(courses.id, courseId));
  if (!row) return null;

  const [sectionRows, lessonRows] = await Promise.all([
    db.select().from(sections).where(eq(sections.courseId, courseId)).orderBy(asc(sections.position)),
    db
      .select({
        id: lessons.id,
        sectionId: lessons.sectionId,
        title: lessons.title,
        isFreePreview: lessons.isFreePreview,
        hasVideo: sql<boolean>`${lessons.videoAssetId} is not null`,
        durationSeconds: lessons.durationSeconds,
        position: lessons.position,
      })
      .from(lessons)
      .where(eq(lessons.courseId, courseId))
      .orderBy(asc(lessons.position)),
  ]);

  return {
    ...row.course,
    thumbnailUrl: thumbnail(row.thumbnailUrl, 960),
    sections: sectionRows.map((section) => ({
      ...section,
      lessons: lessonRows.filter((lesson) => lesson.sectionId === section.id),
    })),
    lessonCount: lessonRows.length,
  };
}

export async function getLessonForAdmin(courseId: string, lessonId: string) {
  if (!idSchema.safeParse(courseId).success || !idSchema.safeParse(lessonId).success) return null;
  const [row] = await db
    .select({
      lesson: lessons,
      courseTitle: courses.title,
      sectionTitle: sections.title,
      videoUrl: mediaAssets.url,
      videoSize: mediaAssets.sizeBytes,
    })
    .from(lessons)
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .innerJoin(sections, eq(sections.id, lessons.sectionId))
    .leftJoin(mediaAssets, eq(mediaAssets.id, lessons.videoAssetId))
    .where(and(eq(lessons.id, lessonId), eq(lessons.courseId, courseId)));
  if (!row) return null;
  // Lesson videos are private, so the admin preview needs a short-lived signed URL.
  const videoPreviewUrl = row.videoUrl && imagekitEnv() ? signedUrl(row.videoUrl) : null;
  return { ...row.lesson, courseTitle: row.courseTitle, sectionTitle: row.sectionTitle, videoPreviewUrl };
}
