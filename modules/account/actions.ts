"use server";

import * as Sentry from "@sentry/nextjs";
import { and, eq, inArray, like, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { aiQuestions, entitlements, lessonProgress, polarCustomers, rateLimits, subscriptions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/user";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { CONFIRM_WORD } from "@/modules/account/confirm";

export type DeleteAccountState = { error?: string };

/** Subscriptions that would still renew: deleting the account mustn't leave someone being charged. */
const RENEWING = ["active", "trialing", "past_due"];

/**
 * "Delete my account" (Privacy Policy, Your Rights). In one transaction it
 * removes the learner's progress, Ask AI history, course access, Polar link,
 * rate-limit counters and the sign-in account itself (neon_auth.user; its
 * sessions and Google/GitHub links cascade). Payment records stay for the
 * period tax law requires (site.legal.paymentRecordYears). Then signs out.
 */
export async function deleteMyAccount(_state: DeleteAccountState, formData: FormData): Promise<DeleteAccountState> {
  const result = await Sentry.withServerActionInstrumentation("deleteMyAccount", { headers: await headers() }, async (): Promise<DeleteAccountState & { done?: true }> => {
    const user = await getCurrentUser();
    if (!user) return { error: "Your session has ended. Sign in again to delete your account." };
    // Checked here, not just in the dialog.
    if (String(formData.get("confirm") ?? "").trim() !== CONFIRM_WORD) return { error: `Type ${CONFIRM_WORD} to confirm.` };

    const limit = await rateLimit("delete-account", await clientKey(user.id), 5, 60 * 60);
    if (!limit.ok) return { error: "Too many attempts. Please wait a few minutes." };

    const renewing = await db
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(and(eq(subscriptions.userId, user.id), inArray(subscriptions.status, RENEWING), eq(subscriptions.cancelAtPeriodEnd, false)))
      .limit(1);
    if (renewing.length > 0) {
      return { error: "Cancel your All-Access subscription in Manage Billing first, so you aren't charged again. Then you can delete your account." };
    }

    try {
      await db.transaction(async (tx) => {
        await tx.delete(lessonProgress).where(eq(lessonProgress.userId, user.id));
        await tx.delete(aiQuestions).where(eq(aiQuestions.userId, user.id));
        await tx.delete(entitlements).where(eq(entitlements.userId, user.id));
        await tx.delete(polarCustomers).where(eq(polarCustomers.userId, user.id));
        await tx.delete(rateLimits).where(like(rateLimits.key, `%user:${user.id}%`));
        // The sign-in account. Sessions and Google/GitHub links cascade.
        await tx.execute(sql`delete from neon_auth."user" where id = ${user.id}`);
      });
    } catch {
      // Never log the raw error: it could quote the user's ID alongside other data.
      Sentry.captureException(new Error("Account deletion failed"), { tags: { feature: "account" } });
      return { error: "We couldn't delete your account just now. Please try again, or email us." };
    }

    // Sign out: expire every sign-in cookie (Secure, as they were set).
    const jar = await cookies();
    for (const cookie of jar.getAll()) {
      if (/^(__Secure-)?neon[-_]auth/.test(cookie.name)) {
        jar.set(cookie.name, "", { path: "/", maxAge: 0, secure: true, httpOnly: true, sameSite: "lax" });
      }
    }
    Sentry.setUser(null);
    Sentry.metrics.count("account.deleted", 1);
    return { done: true };
  });

  // Outside the instrumentation: redirect() works by throwing.
  if (result.done) redirect("/?notice=account-deleted");
  return { error: result.error };
}
