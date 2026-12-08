import { z } from "zod";
import { reachedCompletion, saveProgress } from "@/modules/learning/progress";
import { getLessonAccess, getViewer } from "@/modules/learning/queries";

const bodySchema = z.object({
  lessonId: z.uuid(),
  positionSeconds: z.number().min(0).max(24 * 60 * 60),
  durationSeconds: z.number().min(0).max(24 * 60 * 60).optional(),
  ended: z.boolean().optional(),
});

/**
 * Saves playback position. A route handler rather than a Server Action, so the
 * player can send a final save with `keepalive` while the page is closing.
 * Signed-out preview viewers aren't tracked (Plan.md).
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });

  const viewer = await getViewer();
  if (!viewer.user) return Response.json({ saved: false, reason: "signed-out" }, { status: 401 });

  const { lessonId, positionSeconds, durationSeconds, ended } = parsed.data;
  const lesson = await getLessonAccess(viewer, lessonId);
  if (!lesson) return Response.json({ error: "Not found." }, { status: 404 });
  if (!lesson.access.allowed) return Response.json({ error: "No access." }, { status: 403 });

  const result = await saveProgress({
    userId: viewer.user.id,
    lessonId,
    courseId: lesson.courseId,
    positionSeconds: Math.floor(positionSeconds),
    complete: Boolean(ended) || reachedCompletion(positionSeconds, durationSeconds),
  });
  return Response.json({ saved: true, ...result }, { headers: { "Cache-Control": "no-store" } });
}
