import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db/client";
import { courses, lessons, mediaAssets, plans, sections } from "@/db/schema";
import type { CatalogCourse } from "@/content/catalog";
import { site } from "@/lib/site";
import { imagekitEnv, imageUrl } from "@/lib/media/imagekit";
import { levelLabels } from "@/modules/courses/validation";

/** Every admin change that affects what visitors see expires this tag. */
export const CATALOG_TAG = "catalog";

const thumb = (url: string | null, width: number) => (url && imagekitEnv() ? imageUrl(url, width) : url) ?? undefined;

/** Two letters for the generated artwork when a course has no thumbnail yet. */
const glyphFor = (title: string) => {
  const word = title.replace(/[^A-Za-z0-9 ]/g, "").trim().split(/\s+/)[0] ?? "";
  return (word.charAt(0).toUpperCase() + word.charAt(1).toLowerCase()) || "Co";
};

/** Published courses for the public catalog. Drafts and archived courses never appear. */
export async function getPublishedCourses(): Promise<CatalogCourse[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const rows = await db
    .select({
      id: courses.id,
      slug: courses.slug,
      title: courses.title,
      outcome: courses.outcome,
      topic: courses.topic,
      level: courses.level,
      priceCents: courses.priceCents,
      thumbnailUrl: mediaAssets.url,
      lessonCount: sql<number>`(select count(*)::int from ${lessons} where ${lessons.courseId} = ${courses.id})`,
      seconds: sql<number>`(select coalesce(sum(${lessons.durationSeconds}), 0)::int from ${lessons} where ${lessons.courseId} = ${courses.id})`,
    })
    .from(courses)
    .leftJoin(mediaAssets, eq(mediaAssets.id, courses.thumbnailAssetId))
    .where(eq(courses.status, "PUBLISHED"))
    .orderBy(asc(courses.firstPublishedAt));

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    outcome: row.outcome,
    topic: row.topic || "General",
    level: levelLabels[row.level] as CatalogCourse["level"],
    format: "Self-paced",
    hours: row.seconds / 3600,
    lessons: row.lessonCount,
    price: row.priceCents / 100,
    studentAvatars: [],
    thumbnailUrl: thumb(row.thumbnailUrl, 640),
    glyph: glyphFor(row.title),
    // Real courses never show the sample placeholders: only what's configured in lib/site.ts.
    instructor: site.instructor,
    guarantee: site.refundGuarantee,
  }));
}

/**
 * One published course with its curriculum. Free-preview video URLs are
 * returned unsigned: they are signed per request, outside this cache, so a
 * cached page never holds an expired link.
 */
export async function getPublishedCourse(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const [row] = await db
    .select({ course: courses, thumbnailUrl: mediaAssets.url })
    .from(courses)
    .leftJoin(mediaAssets, eq(mediaAssets.id, courses.thumbnailAssetId))
    .where(and(eq(courses.slug, slug), eq(courses.status, "PUBLISHED")));
  if (!row) return null;

  const [sectionRows, lessonRows] = await Promise.all([
    db.select().from(sections).where(eq(sections.courseId, row.course.id)).orderBy(asc(sections.position)),
    db
      .select({
        id: lessons.id,
        slug: lessons.slug,
        sectionId: lessons.sectionId,
        title: lessons.title,
        summary: lessons.summary,
        isFreePreview: lessons.isFreePreview,
        durationSeconds: lessons.durationSeconds,
        videoUrl: mediaAssets.url,
      })
      .from(lessons)
      .leftJoin(mediaAssets, eq(mediaAssets.id, lessons.videoAssetId))
      .where(eq(lessons.courseId, row.course.id))
      .orderBy(asc(lessons.position)),
  ]);

  const { course } = row;
  const totalSeconds = lessonRows.reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0);
  const preview = lessonRows.find((lesson) => lesson.isFreePreview && lesson.videoUrl);

  return {
    id: course.id as string | null,
    status: course.status,
    updatedAt: course.updatedAt as Date | null,
    slug: course.slug,
    title: course.title,
    outcome: course.outcome,
    description: course.description,
    topic: course.topic || "General",
    level: levelLabels[course.level],
    format: "Self-paced",
    price: course.priceCents / 100,
    hours: totalSeconds / 3600,
    lessonCount: lessonRows.length,
    thumbnailUrl: thumb(row.thumbnailUrl, 1280),
    glyph: glyphFor(course.title),
    instructor: site.instructor,
    guarantee: site.refundGuarantee,
    isSample: false,
    preview: preview ? { id: preview.id, slug: preview.slug, title: preview.title, videoUrl: preview.videoUrl! } : null,
    sections: sectionRows.map((section) => ({
      title: section.title,
      lessons: lessonRows
        .filter((lesson) => lesson.sectionId === section.id)
        .map(({ id, slug, title, summary, isFreePreview, durationSeconds, videoUrl }) => ({
          id: id as string | null,
          slug: slug as string | null,
          title,
          summary,
          isFreePreview,
          durationSeconds,
          hasVideo: videoUrl !== null,
        })),
    })),
  };
}

export type CourseDetail = NonNullable<Awaited<ReturnType<typeof getPublishedCourse>>>;

/** Monthly and lifetime prices for the pricing section, in cents. */
export async function getPublicPlanPrices(): Promise<{ monthly: number | null; lifetime: number | null }> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const rows = await db.select({ kind: plans.kind, priceCents: plans.priceCents }).from(plans);
  const of = (kind: string) => rows.find((row) => row.kind === kind)?.priceCents ?? null;
  return { monthly: of("MONTHLY"), lifetime: of("LIFETIME") };
}
