import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { courses, plans } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth/user";
import { polar, polarConfigured, polarErrorMessage } from "@/lib/polar/client";
import { getOwnedAccess } from "@/modules/payments/entitlements";
import { checkoutBlockReason, type CheckoutKind } from "@/modules/payments/rules";

export type CheckoutRequest = { kind: CheckoutKind; courseSlug?: string };
export type CheckoutOutcome =
  | { type: "redirect"; url: string }
  | { type: "blocked"; message: string; back: string };

/**
 * Creates a Polar checkout for a signed-in, verified user, after the server
 * checks they don't already own it. The user ID travels as both the customer's
 * external ID and checkout metadata, so the webhook can always find them.
 */
export async function startCheckout(user: CurrentUser, request: CheckoutRequest, origin: string): Promise<CheckoutOutcome> {
  if (!user.emailVerified) {
    return { type: "blocked", message: "Please verify your email address before buying.", back: "/account" };
  }
  if (!polarConfigured()) {
    return { type: "blocked", message: "Payments aren't set up yet. Please try again later.", back: "/" };
  }

  let productId: string | null = null;
  let courseId: string | undefined;
  let back = "/#licenses";
  let label = "";

  if (request.kind === "course") {
    const [course] = request.courseSlug
      ? await db.select().from(courses).where(and(eq(courses.slug, request.courseSlug), eq(courses.status, "PUBLISHED")))
      : [];
    if (!course || course.priceCents === 0) return { type: "blocked", message: "That course isn't for sale.", back: "/#courses" };
    productId = course.polarSyncStatus === "SYNCED" ? course.polarProductId : null;
    courseId = course.id;
    back = `/courses/${course.slug}`;
    label = course.title;
  } else {
    const [plan] = await db.select().from(plans).where(eq(plans.kind, request.kind === "monthly" ? "MONTHLY" : "LIFETIME"));
    productId = plan?.polarSyncStatus === "SYNCED" ? plan.polarProductId : null;
    label = plan?.name ?? "";
  }
  if (!productId) return { type: "blocked", message: `${label || "This product"} isn't available to buy yet.`, back };

  const reason = checkoutBlockReason(request.kind, await getOwnedAccess(user.id), courseId);
  if (reason) return { type: "blocked", message: reason, back: courseId ? back : "/account" };

  try {
    const checkout = await polar().checkouts.create({
      products: [productId],
      external_customer_id: user.id,
      customer_email: user.email,
      customer_name: user.name || null,
      metadata: { userId: user.id, kind: request.kind, ...(courseId ? { courseId } : {}) },
      // Polar replaces {CHECKOUT_ID} with the real ID.
      success_url: `${origin}/checkout/success?checkout_id={CHECKOUT_ID}`,
      return_url: `${origin}${back}`,
    });
    return { type: "redirect", url: checkout.url };
  } catch (error) {
    console.error("[checkout] Polar checkout creation failed", polarErrorMessage(error));
    return { type: "blocked", message: "We couldn't start the checkout. Please try again in a moment.", back };
  }
}
