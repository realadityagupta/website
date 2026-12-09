import { expect, test, type Page } from "@playwright/test";
import { testSql, users } from "./test-db";

// Payments against tests/e2e/fake-polar.mjs: real checkout routing, real
// signature checks, real webhook processing and entitlements in the database.

const sql = testSql();
const POLAR = "http://localhost:3102";
const stamp = Date.now();
const course = { slug: `pay-test-${stamp}`, title: `Payment Test ${stamp}`, productId: `prod_course_${stamp}` };
const monthlyProduct = `prod_monthly_${stamp}`;
const lifetimeProduct = `prod_lifetime_${stamp}`;
const subscriptionId = `sub_test_${stamp}`;
const fakeUserIds = [users.grace.id, users.gil.id];
let courseId = "";
let plansBackup: Record<string, unknown>[] = [];

test.describe.configure({ mode: "serial" });

async function signIn(page: Page, provider: "Google" | "GitHub") {
  await page.getByRole("button", { name: `Continue with ${provider}` }).click();
  await page.getByRole("link", { name: "Allow" }).click();
}

/** Signs and delivers an event through the fake Polar server, exactly like Polar. */
async function webhook(event: object, deliveryId?: string) {
  const response = await fetch(`${POLAR}/__webhook`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ event, deliveryId }),
  });
  return (await response.json()) as { status: number; body: { duplicate?: boolean } | null };
}

const gilCustomer = { id: `cus_${users.gil.id}`, external_id: users.gil.id };

function subscriptionEvent(type: string, modifiedAt: Date, overrides: object = {}) {
  return {
    type,
    timestamp: modifiedAt.toISOString(),
    data: {
      id: subscriptionId,
      status: "active",
      cancel_at_period_end: false,
      ends_at: null,
      ended_at: null,
      started_at: new Date(Date.now() - 60_000).toISOString(),
      current_period_end: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      modified_at: modifiedAt.toISOString(),
      product_id: monthlyProduct,
      customer_id: gilCustomer.id,
      customer: gilCustomer,
      metadata: { userId: users.gil.id, kind: "monthly" },
      ...overrides,
    },
  };
}

async function cleanup() {
  await sql`delete from entitlements where user_id = any(${fakeUserIds})`;
  await sql`delete from lifetime_purchases where user_id = any(${fakeUserIds})`;
  await sql`delete from subscriptions where user_id = any(${fakeUserIds})`;
  await sql`delete from course_purchases where user_id = any(${fakeUserIds})`;
  await sql`delete from polar_customers where user_id = any(${fakeUserIds})`;
  await sql`delete from polar_operations where payload->>'polarSubscriptionId' like 'sub_test_%'`;
  await sql`delete from webhook_events where payload->'data'->'customer'->>'external_id' = any(${fakeUserIds})`;
}

async function expectPaidLesson(page: Page, unlocked: boolean) {
  await page.goto(`/courses/${course.slug}/lessons/paid-deep-dive`);
  if (unlocked) await expect(page.getByRole("heading", { name: "Secret notes" })).toBeVisible();
  else await expect(page.getByText("This lesson is part of the full course")).toBeVisible();
}

test.beforeAll(async () => {
  await cleanup();
  const [row] = await sql`
    insert into courses (slug, title, outcome, status, price_cents, polar_sync_status, first_published_at)
    values (${course.slug}, ${course.title}, 'Test outcome', 'PUBLISHED', 2900, 'PENDING', now())
    returning id`;
  courseId = row.id as string;
  const [section] = await sql`insert into sections (course_id, title, position) values (${courseId}, 'Basics', 1) returning id`;
  await sql`
    insert into lessons (course_id, section_id, title, slug, content, is_free_preview, position) values
      (${courseId}, ${section.id}, 'Free Intro', 'free-intro', 'Preview notes', true, 1),
      (${courseId}, ${section.id}, 'Paid Deep Dive', 'paid-deep-dive', ${"## Secret notes\n\nOnly for buyers."}, false, 2)`;
  // The plan rows are shared: remember them exactly, restore them afterwards.
  plansBackup = await sql`select * from plans`;
});

test.afterAll(async () => {
  await cleanup();
  if (courseId) await sql`delete from courses where id = ${courseId}`;
  for (const plan of plansBackup) {
    await sql`
      update plans set polar_product_id = ${plan.polar_product_id}, polar_price_id = ${plan.polar_price_id},
        polar_synced_price_cents = ${plan.polar_synced_price_cents}, polar_sync_status = ${plan.polar_sync_status},
        polar_sync_error = ${plan.polar_sync_error}, polar_synced_at = ${plan.polar_synced_at}
      where kind = ${plan.kind}`;
  }
});

test("a visitor buys a course: sign in, pay on Polar, the webhook grants access", async ({ page, browser }) => {
  test.setTimeout(60_000); // Admin sync, sign-in, checkout and the library, end to end.
  // The admin syncs the course to (fake) Polar, which also refreshes the cached catalog.
  const admin = await browser.newPage();
  await admin.goto("/auth/sign-in");
  await signIn(admin, "Google");
  await admin.goto(`/admin/courses/${courseId}`);
  const synced = admin.waitForResponse((response) => response.request().method() === "POST" && response.ok());
  await admin.getByRole("button", { name: "Sync with Polar" }).click();
  await synced;
  await admin.close();
  const [syncedRow] = await sql`select polar_product_id from courses where id = ${courseId}`;
  course.productId = syncedRow.polar_product_id as string;

  await expectPaidLesson(page, false);

  await page.goto(`/courses/${course.slug}`);
  await page.getByRole("link", { name: "Buy Course" }).click();
  // Signed out: sign-in first, keeping the chosen product.
  await expect(page).toHaveURL(/\/auth\/sign-in\?next=%2Fcheckout/);
  await signIn(page, "GitHub");

  // Back through /checkout and on to Polar's hosted checkout.
  await expect(page.getByRole("heading", { name: "Fake Polar checkout" })).toBeVisible();
  await page.getByRole("link", { name: "Pay" }).click();

  await expect(page).toHaveURL(/\/checkout\/success\?checkout_id=/);
  await page.getByRole("link", { name: "Start Learning" }).click();
  await expect(page).toHaveURL(new RegExp(`/courses/${course.slug}$`));
  await expect(page.getByText("You own this course.")).toBeVisible();
  await expectPaidLesson(page, true);

  const purchases = await sql`select status from course_purchases where user_id = ${users.gil.id} and course_id = ${courseId}`;
  expect(purchases).toEqual([{ status: "PAID" }]);

  // The owned course moves out of the catalog grid into Your Library, ready to start.
  await page.goto("/#courses");
  const library = page.getByRole("region", { name: "Your Library" });
  const card = library.locator("article").filter({ hasText: course.title });
  await expect(card).toBeVisible();
  await expect(card.getByRole("img", { name: "0% complete" })).toBeVisible();
  await expect(page.locator("#courses article").filter({ has: page.getByRole("heading", { name: course.title, exact: true }) })).toHaveCount(1);
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/library.png" });
  await card.getByRole("link", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/courses/${course.slug}/lessons/free-intro$`));
  await page.goto("/#licenses");

  // A signed-in click on a landing plan button reaches Polar (it used to fail with "Failed to fetch").
  await page.locator("#licenses").getByRole("link", { name: "Get All-Access" }).click();
  await expect(page.getByRole("heading", { name: "Fake Polar checkout" })).toBeVisible();
});

test("webhooks: replays, forged signatures, double purchase and refunds", async ({ page, request }) => {
  const [purchase] = await sql`select polar_order_id from course_purchases where user_id = ${users.gil.id} and course_id = ${courseId}`;
  const order = (status: string, refunded: number) => ({
    type: status === "paid" ? "order.paid" : "order.refunded",
    timestamp: new Date().toISOString(),
    data: {
      id: purchase.polar_order_id,
      status,
      total_amount: 2900,
      refunded_amount: refunded,
      billing_reason: "purchase",
      product_id: course.productId,
      customer_id: gilCustomer.id,
      customer: gilCustomer,
      metadata: { userId: users.gil.id, kind: "course", courseId },
    },
  });

  // The same delivery twice: applied once.
  const deliveryId = `msg_replay_${stamp}`;
  expect((await webhook(order("paid", 0), deliveryId)).body?.duplicate).toBe(false);
  expect((await webhook(order("paid", 0), deliveryId)).body?.duplicate).toBe(true);
  const count = await sql`select count(*)::int as n from course_purchases where polar_order_id = ${purchase.polar_order_id}`;
  expect(count[0].n).toBe(1);

  // A forged delivery is rejected before anything is read.
  const forged = await request.post("/api/webhooks/polar", {
    headers: { "webhook-id": "msg_forged", "webhook-timestamp": String(Math.floor(Date.now() / 1000)), "webhook-signature": "v1,bm90LWEtc2lnbmF0dXJl" },
    data: order("refunded", 2900),
  });
  expect(forged.status()).toBe(403);

  // Buying again is refused on the server.
  await page.goto("/auth/sign-in");
  await signIn(page, "GitHub");
  await page.goto(`/checkout?kind=course&course=${course.slug}`);
  await expect(page).toHaveURL(new RegExp(`/courses/${course.slug}`));
  await expect(page.getByRole("status").filter({ hasText: "You already own this course." })).toBeVisible();

  // Plan.md: a partial refund changes nothing; a full refund revokes access.
  await webhook(order("partially_refunded", 1000));
  await expectPaidLesson(page, true);
  await webhook(order("refunded", 2900));
  await expectPaidLesson(page, false);
  const [refunded] = await sql`select status, refunded_amount_cents from course_purchases where polar_order_id = ${purchase.polar_order_id}`;
  expect(refunded).toEqual({ status: "REFUNDED", refunded_amount_cents: 2900 });

  // A refund delivered before its order.paid (order.paid being retried) still wins.
  const earlyId = `order_refund_first_${stamp}`;
  const early = (status: string, refundedAmount: number) => {
    const event = order(status, refundedAmount);
    return { ...event, data: { ...event.data, id: earlyId } };
  };
  expect((await webhook(early("refunded", 2900))).status).toBe(200);
  expect((await webhook(early("paid", 0))).status).toBe(200);
  const [late] = await sql`select id, status, refunded_amount_cents from course_purchases where polar_order_id = ${earlyId}`;
  expect(late).toMatchObject({ status: "REFUNDED", refunded_amount_cents: 2900 });
  const granted = await sql`select count(*)::int as n from entitlements where source_type = 'COURSE_PURCHASE' and source_id = ${late.id}`;
  expect(granted[0].n).toBe(0);
});

test("subscriptions: access, out-of-order deliveries, lifetime upgrade and revocation", async ({ page, request }) => {
  await sql`update plans set polar_product_id = ${monthlyProduct}, polar_sync_status = 'SYNCED' where kind = 'MONTHLY'`;
  await sql`update plans set polar_product_id = ${lifetimeProduct}, polar_sync_status = 'SYNCED' where kind = 'LIFETIME'`;
  await page.goto("/auth/sign-in");
  await signIn(page, "GitHub");

  const t1 = new Date(Date.now() - 60_000);
  expect((await webhook(subscriptionEvent("subscription.active", t1))).status).toBe(200);
  await expectPaidLesson(page, true);

  // An older delivery arriving late is ignored.
  await webhook(subscriptionEvent("subscription.revoked", new Date(t1.getTime() - 3_600_000), { status: "canceled", ended_at: new Date().toISOString() }));
  await expectPaidLesson(page, true);

  // Lifetime during a subscription: lifetime first, then the subscription is cancelled at period end.
  await webhook({
    type: "order.paid",
    timestamp: new Date().toISOString(),
    data: {
      id: `order_lifetime_${stamp}`,
      status: "paid",
      total_amount: 25000,
      refunded_amount: 0,
      billing_reason: "purchase",
      product_id: lifetimeProduct,
      customer_id: gilCustomer.id,
      customer: gilCustomer,
      metadata: { userId: users.gil.id, kind: "lifetime" },
    },
  });
  await expect
    .poll(async () => {
      const calls = (await (await fetch(`${POLAR}/__calls`)).json()) as { op: string; id: string; body?: { cancel_at_period_end?: boolean } }[];
      return calls.some((call) => call.op === "subscriptions.update" && call.id === subscriptionId && call.body?.cancel_at_period_end === true);
    })
    .toBe(true);
  const [operation] = await sql`select status from polar_operations where payload->>'polarSubscriptionId' = ${subscriptionId}`;
  expect(operation.status).toBe("DONE");

  // The subscription ends; Lifetime keeps the door open.
  await webhook(subscriptionEvent("subscription.revoked", new Date(), { status: "canceled", ended_at: new Date().toISOString() }));
  await expectPaidLesson(page, true);
  await page.goto("/account");
  await expect(page.getByText("Lifetime: every course, no renewals")).toBeVisible();

  // Billing portal and the cron endpoint's guard.
  await page.getByRole("link", { name: "Manage Billing" }).click();
  await expect(page.getByRole("heading", { name: "Fake billing portal" })).toBeVisible();
  expect((await request.get("/api/cron/polar")).status()).toBe(401);
  const cron = await request.get("/api/cron/polar", { headers: { authorization: "Bearer playwright-only-cron-secret" } });
  expect(cron.status()).toBe(200);
});
