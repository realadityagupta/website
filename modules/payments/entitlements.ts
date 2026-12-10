import "server-only";
import * as Sentry from "@sentry/nextjs";
import { cache } from "react";
import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { courses, entitlements, lifetimePurchases, subscriptions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/user";
import type { OwnedAccess } from "@/modules/payments/rules";

// The only module that decides who owns what (Plan.md, Architecture).

/** Live now: not revoked, started, not ended. */
const active = and(
  isNull(entitlements.revokedAt),
  sql`${entitlements.startsAt} <= now()`,
  or(isNull(entitlements.endsAt), sql`${entitlements.endsAt} > now()`),
);

/**
 * Whether the user may open a course's paid lessons. Plan.md's archived rule:
 * for an archived course, only entitlements that began before it was archived
 * count, so new subscribers don't get retired courses.
 */
export async function ownsCourse(userId: string, courseId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: entitlements.id })
    .from(entitlements)
    .innerJoin(courses, eq(courses.id, courseId))
    .where(
      and(
        eq(entitlements.userId, userId),
        active,
        or(eq(entitlements.scope, "ALL_ACCESS"), eq(entitlements.courseId, courseId)),
        or(isNull(courses.archivedAt), sql`${entitlements.startsAt} < ${courses.archivedAt}`),
      ),
    )
    .limit(1);
  return Boolean(row);
}

/** What the user owns right now, for checkout guards and the account page. */
export async function getOwnedAccess(userId: string): Promise<OwnedAccess> {
  const [rows, lifetime, subs] = await Promise.all([
    db
      .select({ scope: entitlements.scope, courseId: entitlements.courseId })
      .from(entitlements)
      .where(and(eq(entitlements.userId, userId), active)),
    db
      .select({ id: lifetimePurchases.id })
      .from(lifetimePurchases)
      .where(and(eq(lifetimePurchases.userId, userId), inArray(lifetimePurchases.status, ["PAID", "PARTIALLY_REFUNDED"])))
      .limit(1),
    db
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId, userId),
          inArray(subscriptions.status, ["active", "trialing", "past_due"]),
          eq(subscriptions.cancelAtPeriodEnd, false),
        ),
      )
      .limit(1),
  ]);
  return {
    allAccess: rows.some((row) => row.scope === "ALL_ACCESS"),
    lifetime: lifetime.length > 0,
    activeSubscription: subs.length > 0,
    courseIds: new Set(rows.flatMap((row) => (row.courseId ? [row.courseId] : []))),
  };
}

/** The visitor's plan as a short Sentry tag value. */
export function planTag(owned: OwnedAccess): "lifetime" | "all-access" | "courses" | "none" {
  if (owned.lifetime) return "lifetime";
  if (owned.allAccess) return "all-access";
  return owned.courseIds.size > 0 ? "courses" : "none";
}

export type AccessSummary = Awaited<ReturnType<typeof getAccessSummary>>;

/** Human-facing list for the account page. */
export async function getAccessSummary(userId: string) {
  const [rows, subs] = await Promise.all([
    db
      .select({
        scope: entitlements.scope,
        sourceType: entitlements.sourceType,
        endsAt: entitlements.endsAt,
        courseTitle: courses.title,
        courseSlug: courses.slug,
      })
      .from(entitlements)
      .leftJoin(courses, eq(courses.id, entitlements.courseId))
      .where(and(eq(entitlements.userId, userId), active)),
    db
      .select({
        status: subscriptions.status,
        cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
        currentPeriodEnd: subscriptions.currentPeriodEnd,
        endsAt: subscriptions.endsAt,
      })
      .from(subscriptions)
      .where(and(eq(subscriptions.userId, userId), isNull(subscriptions.endedAt)))
      // Newest period first, so subs[0] below is the one that matters.
      .orderBy(desc(subscriptions.currentPeriodEnd)),
  ]);
  return {
    lifetime: rows.some((row) => row.sourceType === "LIFETIME_PURCHASE"),
    subscription: subs[0] ?? null,
    courses: rows
      .filter((row) => row.scope === "COURSE" && row.courseSlug)
      .map((row) => ({ title: row.courseTitle!, slug: row.courseSlug! })),
    hasAnything: rows.length > 0 || subs.length > 0,
  };
}

/**
 * The signed-in visitor and what they own, once per request. Null when signed
 * out. Reads cookies, so call it from a component inside <Suspense>.
 */
export const getViewerAccess = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const owned = await getOwnedAccess(user.id);
  // Lets Sentry show whether an issue hits paying customers ("plan:lifetime").
  Sentry.setTag("plan", planTag(owned));
  return { user, owned };
});
