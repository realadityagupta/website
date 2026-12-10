import { isAdmin } from "@/lib/auth/admin-access";
import { getCurrentUser } from "@/lib/auth/user";

/**
 * Logs a warning and throws on purpose, so you can check server logs and errors
 * reach Sentry (via consoleLoggingIntegration and onRequestError). Open in development; admins only in
 * production, so nobody else can flood your Sentry quota.
 */
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    const user = await getCurrentUser();
    if (!user || !isAdmin(user)) return Response.json({ error: "Not found." }, { status: 404 });
  }
  const stamp = Date.now();
  // Shows up under Logs (consoleLoggingIntegration), on the same trace as the error.
  console.warn(`Sentry test log (server) ${stamp}`);
  throw new Error(`Sentry test error (server) ${stamp}`);
}
