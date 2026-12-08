"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { setCompletion } from "@/modules/learning/progress";
import { getLessonAccess, getViewer } from "@/modules/learning/queries";

/** "Mark as complete" and its undo. */
export async function setLessonCompletion(lessonId: string, complete: boolean): Promise<{ ok: boolean; error?: string }> {
  if (!z.uuid().safeParse(lessonId).success) return { ok: false, error: "Invalid lesson." };
  const viewer = await getViewer();
  if (!viewer.user) return { ok: false, error: "Sign in to track your progress." };
  const lesson = await getLessonAccess(viewer, lessonId);
  if (!lesson?.access.allowed) return { ok: false, error: "You don't have access to this lesson." };

  await setCompletion({ userId: viewer.user.id, lessonId, courseId: lesson.courseId, complete });
  refresh();
  return { ok: true };
}
