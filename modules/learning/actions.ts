"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { refresh } from "next/cache";
import { z } from "zod";
import { setCompletion } from "@/modules/learning/progress";
import { getLessonAccess, getViewer } from "@/modules/learning/queries";

/** "Mark as complete" and its undo. */
async function setLessonCompletionImpl(lessonId: string, complete: boolean): Promise<{ ok: boolean; error?: string }> {
  if (!z.uuid().safeParse(lessonId).success) return { ok: false, error: "Invalid lesson." };
  const viewer = await getViewer();
  if (!viewer.user) return { ok: false, error: "Sign in to track your progress." };
  const lesson = await getLessonAccess(viewer, lessonId);
  if (!lesson?.access.allowed) return { ok: false, error: "You don't have access to this lesson." };

  await setCompletion({ userId: viewer.user.id, lessonId, courseId: lesson.courseId, complete });
  refresh();
  return { ok: true };
}

/** setLessonCompletion, traced in Sentry: its timing, and errors named after the action. */
export async function setLessonCompletion(lessonId: string, complete: boolean): Promise<{ ok: boolean; error?: string }> {
  return Sentry.withServerActionInstrumentation("setLessonCompletion", { headers: await headers() }, () => setLessonCompletionImpl(lessonId, complete));
}
