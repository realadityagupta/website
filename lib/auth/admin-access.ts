import type { CurrentUser } from "@/lib/auth/user";

/**
 * Admins are the verified emails listed in ADMIN_EMAILS. No sign-up path can
 * create one, so a stranger signing in with Google or GitHub is never an admin.
 * Kept free of server imports so it can be unit tested.
 */
export function isAdminEmail(email: string, list = process.env.ADMIN_EMAILS ?? ""): boolean {
  const admins = list
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.trim().toLowerCase());
}

export function isAdmin(user: Pick<CurrentUser, "email" | "emailVerified">): boolean {
  return user.emailVerified && isAdminEmail(user.email);
}
