import "server-only";
import type { webhooks } from "@polar-sh/sdk/2026-10";
import * as Sentry from "@sentry/nextjs";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  courses,
  coursePurchases,
  entitlements,
  lifetimePurchases,
  plans,
  polarCustomers,
  polarOperations,
  subscriptions,
  webhookEvents,
} from "@/db/schema";
import { isNewerOrSame, purchaseStatusFor, subscriptionAccess, userIdFrom, type PurchaseStatus } from "@/modules/payments/rules";

export type PolarEvent = Awaited<ReturnType<typeof webhooks.validateEvent>>;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Order = Extract<PolarEvent, { type: "order.paid" }>["data"];
type Subscription = Extract<PolarEvent, { type: "subscription.updated" }>["data"];

// A constant format string, so a "%s" inside the message can't forge log output.
const log = (message: string, detail?: Record<string, unknown>) => console.info("[polar-webhook] %s", message, detail ?? "");

/**
 * A payment Polar accepted that the app couldn't apply. Logged and sent to
 * Sentry, because each one is a customer who paid and may not have access.
 */
function needsReview(message: string, detail: Record<string, string | null | undefined>) {
  console.warn("[polar-webhook] %s", message, detail);
  // A named error, not captureMessage: the server SDK attaches a stack to messages
  // and Sentry would title the issue after this function. The fingerprint gives
  // each kind of problem its own issue, grouping repeats of the same kind.
  const error = new Error(message);
  error.name = "PaymentNeedsReview";
  Sentry.captureException(error, {
    level: "warning",
    tags: { flow: "polar-webhook" },
    extra: detail,
    fingerprint: ["payment-needs-review", message],
  });
}

/**
 * Applies one verified webhook. Everything happens in one transaction: the
 * delivery ID is recorded first, so a replayed delivery changes nothing.
 * Returns whether follow-up Polar calls were queued in the outbox.
 */
export async function processPolarEvent(deliveryId: string, event: PolarEvent): Promise<{ duplicate: boolean; queuedOperations: boolean }> {
  return db.transaction(async (tx) => {
    const fresh = await tx
      .insert(webhookEvents)
      .values({ id: deliveryId, type: event.type, payload: event as unknown as object })
      .onConflictDoNothing()
      .returning({ id: webhookEvents.id });
    if (fresh.length === 0) return { duplicate: true, queuedOperations: false };

    let queuedOperations = false;
    switch (event.type) {
      case "order.paid":
        queuedOperations = await applyPaidOrder(tx, event.data);
        break;
      case "order.refunded":
      case "order.updated":
        await applyOrderStatus(tx, event.data);
        break;
      case "subscription.created":
      case "subscription.updated":
      case "subscription.active":
      case "subscription.canceled":
      case "subscription.uncanceled":
      case "subscription.revoked":
      case "subscription.past_due":
        await applySubscription(tx, event.data);
        break;
      case "customer.created":
      case "customer.updated":
        if (event.data.external_id) await linkCustomer(tx, event.data.external_id, event.data.id);
        break;
      default:
        // Recorded above for the audit trail; nothing to apply.
        break;
    }
    return { duplicate: false, queuedOperations };
  });
}

async function linkCustomer(tx: Tx, userId: string, polarCustomerId: string) {
  if (!userIdFrom(null, userId)) return;
  await tx.insert(polarCustomers).values({ userId, polarCustomerId }).onConflictDoNothing();
}

/**
 * The order's status as of the latest refund delivery already recorded. A
 * refund can arrive before order.paid (say, while order.paid is being retried);
 * applyOrderStatus finds no purchase then, so order.paid must not trust its own
 * "paid" snapshot. Refunds only grow, so the largest refunded_amount is newest.
 */
async function settledOrderStatus(tx: Tx, order: Order): Promise<{ status: PurchaseStatus; refundedAmountCents: number }> {
  const [refund] = await tx
    .select({ payload: webhookEvents.payload })
    .from(webhookEvents)
    .where(
      and(
        inArray(webhookEvents.type, ["order.refunded", "order.updated"]),
        sql`${webhookEvents.payload}->'data'->>'id' = ${order.id}`,
      ),
    )
    .orderBy(sql`coalesce((${webhookEvents.payload}->'data'->>'refunded_amount')::bigint, 0) desc`)
    .limit(1);
  const later = (refund?.payload as { data?: { status?: string; refunded_amount?: number } } | undefined)?.data;
  const source = later?.status && (later.refunded_amount ?? 0) > (order.refunded_amount ?? 0) ? later : order;
  return { status: purchaseStatusFor({ status: source.status ?? order.status }), refundedAmountCents: source.refunded_amount ?? 0 };
}

/** A one-time purchase: a course or Lifetime. Subscription orders are driven by subscription events. */
async function applyPaidOrder(tx: Tx, order: Order): Promise<boolean> {
  const userId = userIdFrom(order.metadata, order.customer?.external_id);
  if (!userId) {
    needsReview("order.paid without an app user", { orderId: order.id, customerId: order.customer_id });
    return false;
  }
  await linkCustomer(tx, userId, order.customer_id);
  if (order.billing_reason !== "purchase" || !order.product_id) return false;
  const settled = await settledOrderStatus(tx, order);

  const [course] = await tx.select({ id: courses.id }).from(courses).where(eq(courses.polarProductId, order.product_id));
  if (course) {
    const [purchase] = await tx
      .insert(coursePurchases)
      .values({ userId, courseId: course.id, polarOrderId: order.id, amountCents: order.total_amount, ...settled })
      .onConflictDoUpdate({ target: coursePurchases.polarOrderId, set: { updatedAt: new Date() } })
      .returning({ id: coursePurchases.id, status: coursePurchases.status });
    if (purchase.status !== "REFUNDED") {
      await tx
        .insert(entitlements)
        .values({ userId, scope: "COURSE", courseId: course.id, sourceType: "COURSE_PURCHASE", sourceId: purchase.id })
        .onConflictDoNothing();
      Sentry.metrics.count("purchase.completed", 1, { attributes: { kind: "course" } });
    }
    return false;
  }

  const [lifetime] = await tx.select({ kind: plans.kind }).from(plans).where(and(eq(plans.kind, "LIFETIME"), eq(plans.polarProductId, order.product_id)));
  if (!lifetime) {
    needsReview("order.paid for an unknown product", { orderId: order.id, productId: order.product_id });
    return false;
  }
  const [purchase] = await tx
    .insert(lifetimePurchases)
    .values({ userId, polarOrderId: order.id, amountCents: order.total_amount, ...settled })
    .onConflictDoUpdate({ target: lifetimePurchases.polarOrderId, set: { updatedAt: new Date() } })
    .returning({ id: lifetimePurchases.id, status: lifetimePurchases.status });
  if (purchase.status === "REFUNDED") return false;
  await tx
    .insert(entitlements)
    .values({ userId, scope: "ALL_ACCESS", sourceType: "LIFETIME_PURCHASE", sourceId: purchase.id })
    .onConflictDoNothing();
  Sentry.metrics.count("purchase.completed", 1, { attributes: { kind: "lifetime" } });

  // Plan.md: lifetime is granted first; any monthly plan is then cancelled at
  // period end, with no refund. The Polar call goes through the outbox.
  const running = await tx
    .select({ polarSubscriptionId: subscriptions.polarSubscriptionId })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        inArray(subscriptions.status, ["active", "trialing", "past_due"]),
        eq(subscriptions.cancelAtPeriodEnd, false),
      ),
    );
  for (const sub of running) {
    await tx.insert(polarOperations).values({ type: "CANCEL_SUBSCRIPTION", payload: { polarSubscriptionId: sub.polarSubscriptionId } });
  }
  return running.length > 0;
}

/** Refunds: a full refund revokes the purchase's access; a partial refund is only recorded. */
async function applyOrderStatus(tx: Tx, order: Order) {
  const status = purchaseStatusFor(order);
  const update = { status, refundedAmountCents: order.refunded_amount, updatedAt: new Date() };
  const [course] = await tx
    .update(coursePurchases)
    .set(update)
    .where(eq(coursePurchases.polarOrderId, order.id))
    .returning({ id: coursePurchases.id });
  const [lifetime] = course
    ? []
    : await tx.update(lifetimePurchases).set(update).where(eq(lifetimePurchases.polarOrderId, order.id)).returning({ id: lifetimePurchases.id });
  const purchase = course ?? lifetime;
  if (!purchase || status !== "REFUNDED") return;
  Sentry.metrics.count("purchase.refunded", 1, { attributes: { kind: course ? "course" : "lifetime" } });

  await tx
    .update(entitlements)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(entitlements.sourceType, course ? "COURSE_PURCHASE" : "LIFETIME_PURCHASE"),
        eq(entitlements.sourceId, purchase.id),
        isNull(entitlements.revokedAt),
      ),
    );
}

/**
 * Stores the subscription's latest state and derives its All-Access window.
 * Out-of-order deliveries are ignored by comparing Polar's modified_at.
 * Exported for the reconcile job, which feeds it state fetched from Polar.
 */
export async function applySubscription(tx: Tx, sub: Subscription) {
  const userId = userIdFrom(sub.metadata, sub.customer?.external_id);
  if (!userId) {
    needsReview("subscription without an app user", { subscriptionId: sub.id, customerId: sub.customer_id });
    return;
  }
  // Only the All-Access monthly product grants access.
  const [monthly] = await tx.select({ productId: plans.polarProductId }).from(plans).where(eq(plans.kind, "MONTHLY"));
  if (!monthly?.productId || monthly.productId !== sub.product_id) {
    log("subscription for an unknown product", { subscriptionId: sub.id, productId: sub.product_id });
    return;
  }

  const [stored] = await tx.select().from(subscriptions).where(eq(subscriptions.polarSubscriptionId, sub.id));
  if (stored && !isNewerOrSame(sub.modified_at, stored.polarModifiedAt)) {
    log("stale subscription delivery ignored", { subscriptionId: sub.id });
    return;
  }

  const values = {
    userId,
    polarSubscriptionId: sub.id,
    polarProductId: sub.product_id,
    status: sub.status,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
    currentPeriodEnd: new Date(sub.current_period_end),
    endsAt: sub.ends_at ? new Date(sub.ends_at) : null,
    endedAt: sub.ended_at ? new Date(sub.ended_at) : null,
    polarModifiedAt: sub.modified_at ? new Date(sub.modified_at) : null,
  };
  await tx
    .insert(subscriptions)
    .values(values)
    .onConflictDoUpdate({ target: subscriptions.polarSubscriptionId, set: { ...values, updatedAt: new Date() } });
  await linkCustomer(tx, userId, sub.customer_id);

  const access = subscriptionAccess(sub);
  Sentry.metrics.count("subscription.update", 1, { attributes: { status: sub.status, active: access.active } });
  if (access.active) {
    await tx
      .insert(entitlements)
      .values({
        userId,
        scope: "ALL_ACCESS",
        sourceType: "SUBSCRIPTION",
        sourceId: sub.id,
        startsAt: sub.started_at ? new Date(sub.started_at) : new Date(),
        endsAt: access.endsAt,
      })
      .onConflictDoUpdate({
        target: [entitlements.sourceType, entitlements.sourceId],
        set: { endsAt: access.endsAt, revokedAt: null, updatedAt: new Date() },
      });
  } else {
    // Ended: close the window. Never extend an earlier end.
    await tx
      .update(entitlements)
      .set({ endsAt: sql`least(coalesce(${entitlements.endsAt}, ${access.endsAt}), ${access.endsAt})`, updatedAt: new Date() })
      .where(and(eq(entitlements.sourceType, "SUBSCRIPTION"), eq(entitlements.sourceId, sub.id)));
  }
}
