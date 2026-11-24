import { createNeonAuth } from "@neon/auth/next/server";

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. Add it to .env.local, then restart the dev server.`);
  }
  return value;
}

/**
 * Neon's managed Better Auth. Provides `.handler()` for the API route,
 * `.middleware()` for proxy.ts, and server methods such as `getSession()`.
 * Pages should read the user through lib/auth/user.ts, not this directly.
 */
export const auth = createNeonAuth({
  baseUrl: requiredEnv("NEON_AUTH_BASE_URL"),
  cookies: { secret: requiredEnv("NEON_AUTH_COOKIE_SECRET") },
});
