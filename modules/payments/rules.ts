// Pure payment rules: no database, no network, so every case is unit tested.

import type { NoticeCode } from "@/lib/notices";

export type SubscriptionState = {
  status: string;
  cancel_at_period_end: boolean;
  ends_at: string | null;
  ended_at: string | null;
};

/**
 * Whether a subscription grants access now, and until when (null = open-ended).
 * Plan.md: access continues while Polar retries a failed payment (past_due),
 * and through the paid period after a cancellation. It stops only when the
 * subscription actually ends.
 */
export function subscriptionAccess(sub: SubscriptionState, now = new Date()): { active: boolean; endsAt: Date | null } {
  const endedAt = sub.ended_at ? new Date(sub.ended_at) : null;
  if (endedAt && endedAt <= now) return { active: false, endsAt: endedAt };
  const endsAt = sub.ends_at ? new Date(sub.ends_at) : null;

  if (["active", "trialing", "past_due"].includes(sub.status)) {
    return { active: true, endsAt: sub.cancel_at_period_end ? endsAt : null };
  }
  if (sub.status === "canceled" && endsAt && endsAt > now) return { active: true, endsAt };
  return { active: false, endsAt: endedAt ?? now };
}

/**
 * Webhooks can arrive out of order. Apply a delivery only if it isn't older
 * than what's stored. Missing timestamps can't be compared, so they apply.
 */
export function isNewerOrSame(incomingModifiedAt: string | null | undefined, storedModifiedAt: Date | null): boolean {
  if (!incomingModifiedAt || !storedModifiedAt) return true;
  return new Date(incomingModifiedAt).getTime() >= storedModifiedAt.getTime();
}

export type PurchaseStatus = "PAID" | "PARTIALLY_REFUNDED" | "REFUNDED";

/** Plan.md: only a full refund revokes access. A partial refund is recorded but changes nothing. */
export function purchaseStatusFor(order: { status: string }): PurchaseStatus {
  if (order.status === "refunded") return "REFUNDED";
  if (order.status === "partially_refunded") return "PARTIALLY_REFUNDED";
  return "PAID";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The app user behind a Polar object: our checkout metadata first, then the customer's external ID. */
export function userIdFrom(metadata: Record<string, unknown> | null | undefined, externalId: string | null | undefined): string | null {
  const fromMetadata = metadata?.userId;
  if (typeof fromMetadata === "string" && UUID.test(fromMetadata)) return fromMetadata;
  if (externalId && UUID.test(externalId)) return externalId;
  return null;
}

/**
 * Where sign-in may send someone back to. Only paths the auth proxy covers,
 * because the proxy is what completes OAuth sign-in (see proxy.ts).
 */
export function safeReturnPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return /^\/(checkout|account)([/?#]|$)/.test(next) ? next : null;
}

export type CheckoutKind = "course" | "monthly" | "lifetime";

export type OwnedAccess = {
  allAccess: boolean;
  activeSubscription: boolean;
  lifetime: boolean;
  courseIds: Set<string>;
};

/** Why a checkout shouldn't start (a notice code), or null. Server-side, so nobody pays twice. */
export function checkoutBlockReason(kind: CheckoutKind, owned: OwnedAccess, courseId?: string): NoticeCode | null {
  if (owned.lifetime) return "has-lifetime";
  if (kind === "monthly" && owned.activeSubscription) return "has-subscription";
  // Cancelled but still in the paid period: a new subscription would bill twice for the overlap.
  if (kind === "monthly" && owned.allAccess) return "resume-subscription";
  if (kind === "course" && owned.allAccess) return "all-access-includes";
  if (kind === "course" && courseId && owned.courseIds.has(courseId)) return "owns-course";
  return null;
}
