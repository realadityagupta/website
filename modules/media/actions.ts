"use server";

import { and, eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { courses, lessons, mediaAssets } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/admin";
import { CATALOG_TAG } from "@/modules/courses/public-queries";
import { getFileDetails } from "@/lib/media/imagekit";
import { MEDIA_RULES, mediaFolder } from "@/modules/media/rules";

const targetSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("courseThumbnail"), courseId: z.uuid() }),
  z.object({ kind: z.literal("lessonVideo"), courseId: z.uuid(), lessonId: z.uuid() }),
]);
export type MediaTarget = z.infer<typeof targetSchema>;

const attachSchema = z.object({
  fileId: z.string().min(1).max(100),
  target: targetSchema,
  durationSeconds: z.number().int().min(0).max(24 * 60 * 60).optional(),
});

type Result = { ok: true } | { ok: false; error: string };

/**
 * Called after the browser finishes uploading to ImageKit. The browser only
 * sends the file ID, and the file's real details come from ImageKit, so a
 * forged request can't attach a file from elsewhere, of the wrong type, or
 * a public copy of a lesson video.
 */
export async function attachUpload(input: z.infer<typeof attachSchema>): Promise<Result> {
  const admin = await requireAdmin();
  const parsed = attachSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That upload request was invalid." };
  const { fileId, target, durationSeconds } = parsed.data;
  const rules = MEDIA_RULES[target.kind];

  const file = await getFileDetails(fileId);
  if (!file) return { ok: false, error: "ImageKit doesn't have that file. Please upload it again." };
  if (!file.filePath.startsWith(`${mediaFolder(target.courseId, target.kind)}/`)) {
    return { ok: false, error: "That file was uploaded to the wrong folder." };
  }
  if (!rules.mimeTypes.includes(file.mime)) return { ok: false, error: "That file type isn't allowed here." };
  if (file.size > rules.maxBytes) return { ok: false, error: "That file is too large." };
  if (file.isPrivateFile !== rules.isPrivate) {
    return { ok: false, error: rules.isPrivate ? "Lesson videos must be private files." : "Thumbnails must be public." };
  }

  // The lesson must belong to the course the file was uploaded under.
  if (target.kind === "lessonVideo") {
    const [lesson] = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(and(eq(lessons.id, target.lessonId), eq(lessons.courseId, target.courseId)));
    if (!lesson) return { ok: false, error: "Lesson not found." };
  }

  const duration = file.duration ? Math.round(file.duration) : durationSeconds;
  const [asset] = await db
    .insert(mediaAssets)
    .values({
      kind: rules.kind,
      imagekitFileId: file.fileId,
      filePath: file.filePath,
      url: file.url,
      isPrivate: file.isPrivateFile,
      mimeType: file.mime,
      sizeBytes: file.size,
      width: file.width ?? null,
      height: file.height ?? null,
      durationSeconds: duration ?? null,
      uploadedBy: admin.id,
    })
    .onConflictDoUpdate({ target: mediaAssets.imagekitFileId, set: { url: file.url } })
    .returning({ id: mediaAssets.id });

  if (target.kind === "courseThumbnail") {
    await db.update(courses).set({ thumbnailAssetId: asset.id }).where(eq(courses.id, target.courseId));
  } else {
    await db
      .update(lessons)
      .set({ videoAssetId: asset.id, durationSeconds: duration ?? null })
      .where(eq(lessons.id, target.lessonId));
  }
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true };
}

/** Unlinks the file. It stays in ImageKit, so an accidental removal can be undone by re-uploading. */
export async function detachMedia(input: MediaTarget): Promise<Result> {
  await requireAdmin();
  const parsed = targetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const target = parsed.data;
  if (target.kind === "courseThumbnail") {
    await db.update(courses).set({ thumbnailAssetId: null }).where(eq(courses.id, target.courseId));
  } else {
    await db
      .update(lessons)
      .set({ videoAssetId: null, durationSeconds: null })
      .where(and(eq(lessons.id, target.lessonId), eq(lessons.courseId, target.courseId)));
  }
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true };
}
