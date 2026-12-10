"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { and, asc, desc, eq, gt, like, lt, max, ne, or, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { courses, lessons, sections } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/admin";
import { CATALOG_TAG } from "@/modules/courses/public-queries";
import { syncCourseProduct } from "@/modules/payments/sync";
import {
  courseSchema,
  fieldErrors,
  idSchema,
  lessonSchema,
  nextFreeSlug,
  slugify,
  titleSchema,
  type CourseStatus,
  type FormState,
} from "@/modules/courses/validation";

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "23505";

function courseFields(formData: FormData) {
  return courseSchema.safeParse({
    title: formData.get("title") ?? "",
    slug: formData.get("slug") ?? "",
    outcome: formData.get("outcome") ?? "",
    description: formData.get("description") ?? "",
    topic: formData.get("topic") ?? "",
    level: formData.get("level") ?? "",
    price: formData.get("price") ?? "",
  });
}

function parseId(id: string) {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) throw new Error("Invalid id.");
  return parsed.data;
}

// --- Courses ---------------------------------------------------------------

export async function createCourse(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = courseFields(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  let id: string;
  try {
    [{ id }] = await db.insert(courses).values(parsed.data).returning({ id: courses.id });
  } catch (error) {
    if (isUniqueViolation(error)) return { errors: { slug: "Another course already uses this URL slug." } };
    throw error;
  }
  updateTag(CATALOG_TAG);
  redirect(`/admin/courses/${id}`);
}

export async function updateCourse(courseId: string, _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = courseFields(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  try {
    await db.update(courses).set(parsed.data).where(eq(courses.id, parseId(courseId)));
  } catch (error) {
    if (isUniqueViolation(error)) return { errors: { slug: "Another course already uses this URL slug." } };
    throw error;
  }
  // Keep Polar's product (name, price) in step once the course is on sale or has been synced.
  const [course] = await db.select({ status: courses.status, productId: courses.polarProductId }).from(courses).where(eq(courses.id, courseId));
  let message = "Changes saved.";
  if (course && (course.status !== "DRAFT" || course.productId || parsed.data.priceCents === 0)) {
    const sync = await syncCourseProduct(courseId);
    if (!sync.ok) message = `Changes saved, but Polar wasn't updated: ${sync.error}`;
  }
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true, message };
}

/** The admin's "Sync with Polar" button. */
async function syncCourseWithPolarImpl(courseId: string): Promise<FormState> {
  await requireAdmin();
  const result = await syncCourseProduct(parseId(courseId));
  updateTag(CATALOG_TAG);
  refresh();
  return result.ok ? { ok: true, message: "Synced with Polar." } : { message: result.error };
}

/**
 * Draft -> Published -> Archived -> Published. A course goes back to Draft
 * never, and can be deleted only if it was never published, because once
 * published someone may have bought it.
 */
async function setCourseStatusImpl(courseId: string, next: CourseStatus): Promise<FormState> {
  await requireAdmin();
  const id = parseId(courseId);
  const [course] = await db.select().from(courses).where(eq(courses.id, id));
  if (!course) return { message: "Course not found." };

  const allowed: Record<CourseStatus, CourseStatus[]> = {
    DRAFT: ["PUBLISHED"],
    PUBLISHED: ["ARCHIVED"],
    ARCHIVED: ["PUBLISHED"],
  };
  if (!allowed[course.status].includes(next)) return { message: "That status change isn't allowed." };

  if (next === "PUBLISHED") {
    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(lessons)
      .where(eq(lessons.courseId, id));
    const missing = [
      !course.thumbnailAssetId && "a thumbnail",
      !course.outcome && "an outcome",
      total === 0 && "at least one lesson",
    ].filter(Boolean);
    if (missing.length > 0) return { message: `Add ${missing.join(", ")} before publishing.` };

    // Plan.md: a paid course can't go on sale until Polar can sell it.
    const sync = await syncCourseProduct(id);
    if (!sync.ok) {
      refresh();
      return { message: `Couldn't sync with Polar, so the course wasn't published: ${sync.error}` };
    }
  }

  await db
    .update(courses)
    .set({
      status: next,
      firstPublishedAt: course.firstPublishedAt ?? (next === "PUBLISHED" ? new Date() : null),
      archivedAt: next === "ARCHIVED" ? new Date() : null,
    })
    .where(eq(courses.id, id));
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true };
}

export async function deleteCourse(courseId: string): Promise<FormState> {
  await requireAdmin();
  const id = parseId(courseId);
  const [course] = await db.select({ firstPublishedAt: courses.firstPublishedAt }).from(courses).where(eq(courses.id, id));
  if (!course) return { message: "Course not found." };
  if (course.firstPublishedAt) {
    return { message: "This course has been published, so it can only be archived, not deleted." };
  }
  await db.delete(courses).where(eq(courses.id, id));
  updateTag(CATALOG_TAG);
  redirect("/admin/courses");
}

// --- Sections --------------------------------------------------------------

export async function createSection(courseId: string, _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = parseId(courseId);
  const title = titleSchema.safeParse(formData.get("title") ?? "");
  if (!title.success) return { errors: { title: title.error.issues[0].message } };
  const [{ top }] = await db.select({ top: max(sections.position) }).from(sections).where(eq(sections.courseId, id));
  await db.insert(sections).values({ courseId: id, title: title.data, position: (top ?? 0) + 1 });
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true };
}

export async function renameSection(sectionId: string, _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const title = titleSchema.safeParse(formData.get("title") ?? "");
  if (!title.success) return { errors: { title: title.error.issues[0].message } };
  await db.update(sections).set({ title: title.data }).where(eq(sections.id, parseId(sectionId)));
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true };
}

export async function deleteSection(sectionId: string): Promise<void> {
  await requireAdmin();
  await db.delete(sections).where(eq(sections.id, parseId(sectionId)));
  updateTag(CATALOG_TAG);
  refresh();
}

/** Swaps positions with the neighbour above or below, in one transaction. */
export async function moveSection(sectionId: string, direction: "up" | "down"): Promise<void> {
  await requireAdmin();
  const id = parseId(sectionId);
  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(sections).where(eq(sections.id, id));
    if (!current) return;
    const [neighbour] = await tx
      .select()
      .from(sections)
      .where(
        and(
          eq(sections.courseId, current.courseId),
          direction === "up" ? lt(sections.position, current.position) : gt(sections.position, current.position),
        ),
      )
      .orderBy(direction === "up" ? desc(sections.position) : asc(sections.position))
      .limit(1);
    if (!neighbour) return;
    await tx.update(sections).set({ position: neighbour.position }).where(eq(sections.id, current.id));
    await tx.update(sections).set({ position: current.position }).where(eq(sections.id, neighbour.id));
  });
  updateTag(CATALOG_TAG);
  refresh();
}

// --- Lessons ---------------------------------------------------------------

/** One query for every slug that could clash, then pick the lowest free one. */
async function uniqueLessonSlug(courseId: string, base: string, exceptId?: string) {
  const root = base || "lesson";
  const rows = await db
    .select({ slug: lessons.slug })
    .from(lessons)
    .where(
      and(
        eq(lessons.courseId, courseId),
        or(eq(lessons.slug, root), like(lessons.slug, `${root}-%`)),
        exceptId ? ne(lessons.id, exceptId) : undefined,
      ),
    );
  return nextFreeSlug(root, rows.map((row) => row.slug));
}

const SLUG_RACE = "Another lesson took that slug at the same moment. Save again.";

export async function createLesson(sectionId: string, _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = parseId(sectionId);
  const title = titleSchema.safeParse(formData.get("title") ?? "");
  if (!title.success) return { errors: { title: title.error.issues[0].message } };
  const [section] = await db.select().from(sections).where(eq(sections.id, id));
  if (!section) return { message: "Section not found." };

  const [{ top }] = await db.select({ top: max(lessons.position) }).from(lessons).where(eq(lessons.sectionId, id));
  // The unique index is the real guard: if another save wins the race, report it instead of crashing.
  let lesson: { id: string };
  try {
    [lesson] = await db
      .insert(lessons)
      .values({
        courseId: section.courseId,
        sectionId: id,
        title: title.data,
        slug: await uniqueLessonSlug(section.courseId, slugify(title.data)),
        position: (top ?? 0) + 1,
      })
      .returning({ id: lessons.id });
  } catch (error) {
    if (isUniqueViolation(error)) return { errors: { title: SLUG_RACE } };
    throw error;
  }
  updateTag(CATALOG_TAG);
  redirect(`/admin/courses/${section.courseId}/lessons/${lesson.id}`);
}

export async function updateLesson(lessonId: string, _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = parseId(lessonId);
  const parsed = lessonSchema.safeParse({
    title: formData.get("title") ?? "",
    slug: formData.get("slug") ?? "",
    summary: formData.get("summary") ?? "",
    content: formData.get("content") ?? "",
    isFreePreview: formData.get("isFreePreview") === "on",
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const [lesson] = await db.select({ courseId: lessons.courseId }).from(lessons).where(eq(lessons.id, id));
  if (!lesson) return { message: "Lesson not found." };
  const slug = await uniqueLessonSlug(lesson.courseId, parsed.data.slug, id);
  if (slug !== parsed.data.slug && formData.get("slug")) {
    return { errors: { slug: "Another lesson in this course already uses this slug." } };
  }
  try {
    await db.update(lessons).set({ ...parsed.data, slug }).where(eq(lessons.id, id));
  } catch (error) {
    if (isUniqueViolation(error)) return { errors: { slug: SLUG_RACE } };
    throw error;
  }
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true, message: "Lesson saved." };
}

export async function deleteLesson(lessonId: string): Promise<void> {
  await requireAdmin();
  const [lesson] = await db
    .delete(lessons)
    .where(eq(lessons.id, parseId(lessonId)))
    .returning({ courseId: lessons.courseId });
  updateTag(CATALOG_TAG);
  redirect(lesson ? `/admin/courses/${lesson.courseId}` : "/admin/courses");
}

export async function moveLesson(lessonId: string, direction: "up" | "down"): Promise<void> {
  await requireAdmin();
  const id = parseId(lessonId);
  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(lessons).where(eq(lessons.id, id));
    if (!current) return;
    const [neighbour] = await tx
      .select()
      .from(lessons)
      .where(
        and(
          eq(lessons.sectionId, current.sectionId),
          direction === "up" ? lt(lessons.position, current.position) : gt(lessons.position, current.position),
        ),
      )
      .orderBy(direction === "up" ? desc(lessons.position) : asc(lessons.position))
      .limit(1);
    if (!neighbour) return;
    await tx.update(lessons).set({ position: neighbour.position }).where(eq(lessons.id, current.id));
    await tx.update(lessons).set({ position: current.position }).where(eq(lessons.id, neighbour.id));
  });
  updateTag(CATALOG_TAG);
  refresh();
}

/** setCourseStatus, traced in Sentry: its timing, and errors named after the action. */
export async function setCourseStatus(courseId: string, next: CourseStatus): Promise<FormState> {
  return Sentry.withServerActionInstrumentation("setCourseStatus", { headers: await headers() }, () => setCourseStatusImpl(courseId, next));
}

/** syncCourseWithPolar, traced in Sentry: its timing, and errors named after the action. */
export async function syncCourseWithPolar(courseId: string): Promise<FormState> {
  return Sentry.withServerActionInstrumentation("syncCourseWithPolar", { headers: await headers() }, () => syncCourseWithPolarImpl(courseId));
}
