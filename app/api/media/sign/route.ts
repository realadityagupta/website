import { z } from "zod";
import { isFileUrl, stripSignature } from "@/lib/media/file-url";
import { imagekitEnv, signedUrl } from "@/lib/media/imagekit";
import { getLessonAccess, getViewer } from "@/modules/learning/queries";

const bodySchema = z.object({ lessonId: z.uuid(), url: z.url().max(2048) });
const text = (body: string, status: number) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/**
 * The ImageKit player's signer. It calls this for every private resource it
 * loads: the video, its poster and its seek thumbnails. A URL is signed only
 * if the viewer may watch the lesson AND the URL belongs to that lesson's own
 * video file. Answers in plain text, as the player expects.
 */
export async function POST(request: Request) {
  const env = imagekitEnv();
  if (!env) return text("Video delivery isn't configured.", 503);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return text("Invalid request.", 400);
  const { lessonId } = parsed.data;
  const url = stripSignature(parsed.data.url);

  const lesson = await getLessonAccess(await getViewer(), lessonId);
  if (!lesson || !lesson.filePath) return text("Not found.", 404);
  if (!lesson.access.allowed) return text("You don't have access to this lesson.", 403);
  if (!isFileUrl(url, env.urlEndpoint, lesson.filePath)) return text("That URL doesn't belong to this lesson.", 403);

  return text(signedUrl(url, 60 * 60), 200);
}
