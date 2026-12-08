import { createNeonAuth } from "@neon/auth/next/server";
import { readAuthEnv } from "@/lib/auth/env";

const { baseUrl, cookieSecret } = readAuthEnv();

/**
 * Neon's managed Better Auth. Provides `.handler()` for the API route,
 * `.middleware()` for proxy.ts, and server methods such as `getSession()`.
 * Pages should read the user through lib/auth/user.ts, not this directly.
 */
export const auth = createNeonAuth({
  baseUrl,
  cookies: { secret: cookieSecret },
});
