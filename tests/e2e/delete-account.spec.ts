import { expect, test, type Page } from "@playwright/test";
import { testSql, users } from "./test-db";

// "Delete Account" as the fake GitHub student: blocked while All-Access would
// renew, then a real deletion that removes their data but keeps payment records,
// and signs them out. The fake student isn't in neon_auth (the fake sign-in
// server holds it), so that part deletes nothing here; only seeded rows are touched.

const sql = testSql();
const stamp = Date.now();
const gil = users.gil.id;
const orderId = `order_delete_test_${stamp}`;
const subId = `sub_delete_test_${stamp}`;
let lessonId = "";
let courseId = "";

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const [lesson] = await sql`select l.id, l.course_id from lessons l join courses c on c.id = l.course_id where c.status = 'PUBLISHED' limit 1`;
  lessonId = lesson.id;
  courseId = lesson.course_id;
  await sql`insert into lesson_progress (user_id, lesson_id, course_id, position_seconds) values (${gil}, ${lessonId}, ${courseId}, 42) on conflict do nothing`;
  await sql`insert into ai_questions (user_id, lesson_id, question, answer, model) values (${gil}, ${lessonId}, ${`Delete test ${stamp}`}, 'answer', 'test')`;
  await sql`insert into rate_limits (key, window_start, hits) values (${`ai-ask-burst:user:${gil}:${stamp}`}, now(), 1)`;
  await sql`insert into lifetime_purchases (user_id, polar_order_id, amount_cents, status) values (${gil}, ${orderId}, 100, 'PAID')`;
  await sql`insert into subscriptions (user_id, polar_subscription_id, polar_product_id, status, cancel_at_period_end) values (${gil}, ${subId}, 'prod_delete_test', 'active', false)`;
});

test.afterAll(async () => {
  await sql`delete from lifetime_purchases where polar_order_id = ${orderId}`;
  await sql`delete from subscriptions where polar_subscription_id = ${subId}`;
  await sql`delete from ai_questions where question = ${`Delete test ${stamp}`}`;
  await sql`delete from rate_limits where key = ${`ai-ask-burst:user:${gil}:${stamp}`}`;
});

async function signInAsStudent(page: Page) {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await page.getByRole("link", { name: "Allow" }).click();
  await page.waitForURL(/\/account/);
}

test("is blocked while an All-Access subscription would still renew", async ({ page }) => {
  await signInAsStudent(page);
  await page.getByRole("button", { name: "Delete Account" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete Your Account?" });
  await expect(dialog.getByText(/still set to renew/)).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Manage Billing" })).toHaveAttribute("href", "/api/billing/portal");
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await dialog.screenshot({ path: "test-results/delete-blocked.png" });
});

test("deletes the account's data, keeps payment records, and signs out", async ({ page }) => {
  await sql`update subscriptions set cancel_at_period_end = true where polar_subscription_id = ${subId}`;
  await signInAsStudent(page);
  await page.getByRole("button", { name: "Delete Account" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete Your Account?" });
  const confirm = dialog.getByRole("button", { name: "Delete My Account" });

  await expect(dialog.getByText("Payment records, for 8 years")).toBeVisible();
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel(/to confirm/).fill("delete");
  await expect(confirm).toBeDisabled(); // must match exactly
  await dialog.getByLabel(/to confirm/).fill("DELETE");
  await dialog.screenshot({ path: "test-results/delete-confirm.png" });
  await confirm.click();

  await page.waitForURL((url) => url.pathname === "/");
  await expect(page.getByRole("status").filter({ hasText: "Your account has been deleted" })).toBeVisible();

  const [counts] = await sql`
    select
      (select count(*)::int from lesson_progress where user_id = ${gil}) as progress,
      (select count(*)::int from ai_questions where user_id = ${gil}) as questions,
      (select count(*)::int from rate_limits where key like ${`%user:${gil}%`}) as limits,
      (select count(*)::int from lifetime_purchases where polar_order_id = ${orderId}) as payments`;
  expect(counts).toEqual({ progress: 0, questions: 0, limits: 0, payments: 1 });

  // Signed out: the account page sends them to sign-in.
  await page.goto("/account");
  await expect(page).toHaveURL(/\/auth\/sign-in/);
});
