import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { lessonProgress } from "@/db/schema";

/** A lesson counts as complete once 90% has been watched (Plan.md). */
export const COMPLETE_AT = 0.9;

export function reachedCompletion(positionSeconds: number, durationSeconds: number | undefined): boolean {
  return Boolean(durationSeconds && durationSeconds > 0 && positionSeconds / durationSeconds >= COMPLETE_AT);
}

/**
 * Saves where the learner is. Completion only ever moves forward here:
 * rewatching a finished lesson updates the position but keeps it complete.
 */
export async function saveProgress(input: {
  userId: string;
  lessonId: string;
  courseId: string;
  positionSeconds: number;
  complete: boolean;
}) {
  const now = new Date();
  const [row] = await db
    .insert(lessonProgress)
    .values({
      userId: input.userId,
      lessonId: input.lessonId,
      courseId: input.courseId,
      positionSeconds: input.positionSeconds,
      completedAt: input.complete ? now : null,
      lastWatchedAt: now,
    })
    .onConflictDoUpdate({
      target: [lessonProgress.userId, lessonProgress.lessonId],
      set: {
        positionSeconds: input.positionSeconds,
        lastWatchedAt: now,
        completedAt: input.complete ? sql`coalesce(${lessonProgress.completedAt}, now())` : sql`${lessonProgress.completedAt}`,
      },
    })
    .returning({ completedAt: lessonProgress.completedAt });
  return { completed: row.completedAt !== null };
}

/** The manual toggle. Unlike playback, this can also mark a lesson not complete. */
export async function setCompletion(input: { userId: string; lessonId: string; courseId: string; complete: boolean }) {
  const now = new Date();
  await db
    .insert(lessonProgress)
    .values({ ...input, positionSeconds: 0, completedAt: input.complete ? now : null, lastWatchedAt: now })
    .onConflictDoUpdate({
      target: [lessonProgress.userId, lessonProgress.lessonId],
      set: { completedAt: input.complete ? now : null, lastWatchedAt: now },
    });
}
