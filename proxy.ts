import { auth } from "@/lib/auth/server";

/*
 * Redirects signed-out visitors away from private routes. This is only an
 * early check: pages still verify the user with requireUser().
 *
 * It also completes Google and GitHub sign-in. Neon returns the visitor with
 * a one-time verifier in the URL, and this proxy exchanges it for the session
 * cookie. Sign-in must therefore return to a path matched below, which is why
 * AFTER_SIGN_IN_PATH in lib/auth/client.ts is /account.
 */
export default auth.middleware({ loginUrl: "/auth/sign-in" });

export const config = {
  matcher: ["/account/:path*", "/admin/:path*"],
};
