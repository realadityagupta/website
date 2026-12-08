import "server-only";
import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/auth/admin-access";
import { requireUser, type CurrentUser } from "@/lib/auth/user";

/**
 * The gate for every admin page, Server Action and Route Handler. Signed-out
 * visitors go to sign-in. Signed-in non-admins get the not-found page, so the
 * admin area isn't advertised.
 */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}
