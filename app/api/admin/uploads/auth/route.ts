import { isAdmin } from "@/lib/auth/admin-access";
import { getCurrentUser } from "@/lib/auth/user";
import { createUploadAuth, imagekitEnv } from "@/lib/media/imagekit";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const noStore = { "Cache-Control": "no-store" };

/**
 * Issues a signature for one direct browser-to-ImageKit upload. Admins only.
 * Answers with JSON errors rather than redirects: fetch() follows a redirect
 * with the same POST, which ends at a page and returns an empty body.
 */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Your session has expired. Sign in again." }, { status: 401, headers: noStore });
  }
  if (!isAdmin(user)) {
    return Response.json({ error: "Only admins can upload files." }, { status: 403, headers: noStore });
  }
  // An upload needs one signature; 30 a minute covers a busy admin, not a script.
  const limit = await rateLimit("upload-auth", await clientKey(user.id), 30, 60);
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!imagekitEnv()) {
    return Response.json({ error: "Uploads aren't configured yet. Add the ImageKit keys." }, { status: 503, headers: noStore });
  }
  try {
    return Response.json(createUploadAuth(), { headers: noStore });
  } catch (error) {
    console.error("[uploads/auth] Could not sign the upload", error);
    return Response.json({ error: "Couldn't sign the upload. Check the ImageKit keys." }, { status: 500, headers: noStore });
  }
}
