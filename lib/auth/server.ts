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
  // getSession() trusts the signed session-data cookie until it expires, without
  // asking the auth server. 60 s (default 300) bounds how long another device
  // stays signed in after the account is deleted or its sessions are revoked.
  cookies: { secret: cookieSecret, sessionDataTtl: 60 },
});
