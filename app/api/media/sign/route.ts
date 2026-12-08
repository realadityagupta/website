import { z } from "zod";
import { isFileUrl, stripSignature } from "@/lib/media/file-url";
import { imagekitEnv, signedUrl } from "@/lib/media/imagekit";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { getLessonAccess, getViewer } from "@/modules/learning/queries";

const bodySchema = z.object({ lessonId: z.uuid(), url: z.url().max(2048) });
const text = (body: string, status: number) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/** Plan.md, assumption 5. The player asks again for each resource, so short links cost nothing. */
const SIGNED_URL_SECONDS = 30 * 60;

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

  const viewer = await getViewer();
  // Free previews make this public, so cap it per user, or per IP when signed out.
  // A lesson view needs about 3 signatures; 120 a minute leaves room for seeking and lesson hopping.
  const limit = await rateLimit("sign", await clientKey(viewer.user?.id), 120, 60);
  if (!limit.ok) return tooManyRequests(limit.retryAfter, true);

  // Sign exactly the URL that was checked: the parsed, normalised form, without old signatures.
  let url: string;
  try {
    url = new URL(stripSignature(parsed.data.url)).href;
  } catch {
    return text("Invalid request.", 400);
  }

  const lesson = await getLessonAccess(viewer, parsed.data.lessonId);
  if (!lesson || !lesson.filePath) return text("Not found.", 404);
  if (!lesson.access.allowed) return text("You don't have access to this lesson.", 403);
  if (!isFileUrl(url, env.urlEndpoint, lesson.filePath)) return text("That URL doesn't belong to this lesson.", 403);

  return text(signedUrl(url, SIGNED_URL_SECONDS), 200);
}
