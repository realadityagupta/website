import { expect, test } from "@playwright/test";
import { testSql, users } from "./test-db";

// Ask AI's panel as a signed-in learner: the usage meter, the conversation,
// a failed question costing nothing, and the locked state at the limit. The
// server has a fake Gemini key and no Groq key (playwright.config.ts), so no
// real AI is called and no quota is spent. Only rows this test creates are removed.

const sql = testSql();
const stamp = Date.now();
let lesson: { id: string; slug: string; course: string } | undefined;
let createdSummary = false;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  [lesson] = (await sql`
    select l.id, l.slug, c.slug as course from lessons l join courses c on c.id = l.course_id
    where c.status = 'PUBLISHED' and l.is_free_preview order by c.slug, l.position limit 1`) as typeof lesson[];
  if (!lesson) return;
  const [existing] = await sql`select 1 from lesson_ai where lesson_id = ${lesson.id}`;
  if (!existing) {
    createdSummary = true;
    await sql`insert into lesson_ai (lesson_id, transcript, transcript_source, summary, summary_status, summary_updated_at)
      values (${lesson.id}, 'test transcript', 'PASTE',
        ${"### Overview\nA short overview of the lesson.\n\n### Key Points\n- First point\n- Second point\n\n### Key Takeaways\n- Practise it."},
        'DONE', now())`;
  }
  // Four earlier answers for the fake student, oldest first.
  for (let i = 4; i >= 1; i--) {
    await sql`insert into ai_questions (user_id, lesson_id, question, answer, model, created_at)
      values (${users.gil.id}, ${lesson.id}, ${`Seeded question ${i} ${stamp}`}, ${`Seeded **answer** ${i}.`}, 'test', now() - make_interval(mins => ${i * 10}))`;
  }
});

test.afterAll(async () => {
  if (!lesson) return;
  await sql`delete from ai_questions where user_id = ${users.gil.id} and question like ${`%${stamp}%`}`;
  if (createdSummary) await sql`delete from lesson_ai where lesson_id = ${lesson.id}`;
});

async function signInAsStudent(page: import("@playwright/test").Page) {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await page.getByRole("link", { name: "Allow" }).click();
  await page.waitForURL(/\/account/);
}

test("meter, conversation, and a failed question that costs nothing", async ({ page }) => {
  test.skip(!lesson, "No published free-preview lesson to test with.");
  await signInAsStudent(page);
  await page.goto(`/courses/${lesson!.course}/lessons/${lesson!.slug}`);

  const ask = page.getByRole("region", { name: "Ask AI" });
  await expect(ask.getByText("6 of 10 left")).toBeVisible();
  // Last three exchanges visible, the oldest behind "Show earlier".
  await expect(ask.getByText(`Seeded question 3 ${stamp}`)).toBeVisible();
  await expect(ask.getByText(`Seeded question 4 ${stamp}`)).toBeHidden();
  await ask.getByText("Show earlier (1)").click();
  await expect(ask.getByText(`Seeded question 4 ${stamp}`)).toBeVisible();
  await expect(ask.getByText("AI Assistant").first()).toBeVisible();

  // Summary: overview first, the rest one click away.
  const summary = page.getByRole("region", { name: "Summary" });
  await expect(summary.getByText("AI-generated")).toBeVisible();
  await summary.screenshot({ path: "test-results/ask-ai-summary.png" });
  await page.waitForTimeout(1000); // let the newest answer's entrance finish
  await ask.screenshot({ path: "test-results/ask-ai-panel.png" });
  // The same panel in light theme and at phone width.
  await page.evaluate(() => (document.documentElement.dataset.theme = "light"));
  await ask.screenshot({ path: "test-results/ask-ai-panel-light.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await ask.getByRole("textbox").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/ask-ai-mobile.png" });
  await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
  await page.setViewportSize({ width: 1280, height: 720 });

  // Enter sends. The fake key fails: friendly error, the question stays, nothing is used.
  const box = ask.getByRole("textbox", { name: "Your question about this lesson" });
  await box.fill(`Does this fail safely ${stamp}?`);
  await box.press("Enter");
  await expect(ask.getByRole("alert")).toHaveText(/Something went wrong with the AI assistant|AI is busy/, { timeout: 60_000 });
  await expect(box).toHaveValue(`Does this fail safely ${stamp}?`);
  await page.reload();
  await expect(page.getByRole("region", { name: "Ask AI" }).getByText("6 of 10 left")).toBeVisible();
});

test("locks at the daily limit and says when the next question frees up", async ({ page }) => {
  test.skip(!lesson, "No published free-preview lesson to test with.");
  for (let i = 0; i < 6; i++) {
    await sql`insert into ai_questions (user_id, lesson_id, question, answer, model)
      values (${users.gil.id}, ${lesson!.id}, ${`Seeded extra ${i} ${stamp}`}, 'Seeded answer.', 'test')`;
  }
  await signInAsStudent(page);
  await page.goto(`/courses/${lesson!.course}/lessons/${lesson!.slug}`);

  const ask = page.getByRole("region", { name: "Ask AI" });
  await expect(ask.getByText("0 of 10 left")).toBeVisible();
  await expect(ask.getByText("You've used today's 10 questions.")).toBeVisible();
  await expect(ask.getByText(/Your next one is available at \d/)).toBeVisible();
  await expect(ask.getByRole("textbox")).toHaveCount(0);
  await ask.getByRole("status").scrollIntoViewIfNeeded();
  await ask.getByRole("status").screenshot({ path: "test-results/ask-ai-locked.png" });
});
