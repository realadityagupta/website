import { describe, expect, it } from "vitest";
import {
  checkoutBlockReason,
  isNewerOrSame,
  purchaseStatusFor,
  safeReturnPath,
  subscriptionAccess,
  userIdFrom,
  type OwnedAccess,
} from "@/modules/payments/rules";

const now = new Date("2027-01-15T12:00:00Z");
const later = "2027-02-15T12:00:00Z";
const earlier = "2027-01-01T12:00:00Z";
const sub = (overrides: object) => ({ status: "active", cancel_at_period_end: false, ends_at: null, ended_at: null, ...overrides });

describe("subscriptionAccess", () => {
  it("is open-ended while active, and while Polar retries a failed payment", () => {
    expect(subscriptionAccess(sub({}), now)).toEqual({ active: true, endsAt: null });
    expect(subscriptionAccess(sub({ status: "past_due" }), now)).toEqual({ active: true, endsAt: null });
  });

  it("runs to the end of the paid period after a cancellation", () => {
    expect(subscriptionAccess(sub({ cancel_at_period_end: true, ends_at: later }), now)).toEqual({ active: true, endsAt: new Date(later) });
    expect(subscriptionAccess(sub({ status: "canceled", ends_at: later }), now)).toEqual({ active: true, endsAt: new Date(later) });
  });

  it("stops once the subscription has ended or never started", () => {
    expect(subscriptionAccess(sub({ status: "canceled", ended_at: earlier }), now)).toEqual({ active: false, endsAt: new Date(earlier) });
    expect(subscriptionAccess(sub({ status: "incomplete" }), now).active).toBe(false);
    expect(subscriptionAccess(sub({ status: "unpaid" }), now).active).toBe(false);
  });
});

describe("webhook ordering", () => {
  it("applies newer or equal deliveries, and ones it can't compare", () => {
    expect(isNewerOrSame(later, new Date(earlier))).toBe(true);
    expect(isNewerOrSame(earlier, new Date(earlier))).toBe(true);
    expect(isNewerOrSame(earlier, new Date(later))).toBe(false);
    expect(isNewerOrSame(null, new Date(later))).toBe(true);
  });
});

describe("refunds", () => {
  it("maps Polar order status: only a full refund is REFUNDED", () => {
    expect(purchaseStatusFor({ status: "paid" })).toBe("PAID");
    expect(purchaseStatusFor({ status: "partially_refunded" })).toBe("PARTIALLY_REFUNDED");
    expect(purchaseStatusFor({ status: "refunded" })).toBe("REFUNDED");
  });
});

describe("userIdFrom", () => {
  const id = "0b3c6a52-6f0e-4c1d-9b8a-1f2e3d4c5b6a";
  it("prefers checkout metadata, falls back to the external ID, and rejects junk", () => {
    expect(userIdFrom({ userId: id }, null)).toBe(id);
    expect(userIdFrom({}, id)).toBe(id);
    expect(userIdFrom({ userId: "1 or 1=1" }, "not-a-uuid")).toBeNull();
  });
});

describe("safeReturnPath", () => {
  it("only allows paths the auth proxy covers", () => {
    expect(safeReturnPath("/checkout?kind=course&course=rust")).toBe("/checkout?kind=course&course=rust");
    expect(safeReturnPath("/account")).toBe("/account");
    expect(safeReturnPath("/courses/rust")).toBeNull();
    expect(safeReturnPath("//evil.example/checkout")).toBeNull();
    expect(safeReturnPath("https://evil.example")).toBeNull();
    expect(safeReturnPath("/checkoutx")).toBeNull();
  });
});

describe("checkoutBlockReason", () => {
  const none: OwnedAccess = { allAccess: false, activeSubscription: false, lifetime: false, courseIds: new Set() };
  it("lets a first purchase through", () => {
    expect(checkoutBlockReason("course", none, "c1")).toBeNull();
    expect(checkoutBlockReason("monthly", none)).toBeNull();
  });
  it("stops paying twice", () => {
    expect(checkoutBlockReason("course", { ...none, courseIds: new Set(["c1"]) }, "c1")).toBe("owns-course");
    expect(checkoutBlockReason("course", { ...none, allAccess: true }, "c1")).toBe("all-access-includes");
    expect(checkoutBlockReason("monthly", { ...none, allAccess: true, activeSubscription: true })).toBe("has-subscription");
    expect(checkoutBlockReason("lifetime", { ...none, lifetime: true })).toBe("has-lifetime");
  });
  it("stops a second subscription while a cancelled one still grants access", () => {
    expect(checkoutBlockReason("monthly", { ...none, allAccess: true, activeSubscription: false })).toBe("resume-subscription");
  });
  it("allows upgrading from monthly to lifetime", () => {
    expect(checkoutBlockReason("lifetime", { ...none, allAccess: true, activeSubscription: true })).toBeNull();
  });
});
