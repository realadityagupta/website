import "server-only";
import * as Sentry from "@sentry/nextjs";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/lib/auth/server";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  emailVerified: boolean;
};

/**
 * The one place pages and server actions read the signed-in user.
 * It reads cookies, so call it from a component inside <Suspense>.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Defer to request time before the SDK reads cookies. Otherwise the SDK
  // catches the read Next.js cancels during the build and logs it as an error.
  await connection();
  const { data } = await auth.getSession();
  const user = data?.user;
  if (!user) return null;
  // Errors in this request show which account they affected: the ID only, never
  // the name or email (Privacy Policy). Support can look it up from the user's email.
  Sentry.setUser({ id: user.id });
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    emailVerified: Boolean(user.emailVerified),
  };
}

/** Like getCurrentUser, but sends signed-out visitors to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/sign-in");
  return user;
}
