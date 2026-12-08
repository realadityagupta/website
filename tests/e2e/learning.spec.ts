import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, provider: "Google" | "GitHub") {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: `Continue with ${provider}` }).click();
  await page.getByRole("link", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/account$/);
}

test("lesson player: notes, mark complete, the 90% rule and access", async ({ page, browser }) => {
  const stamp = Date.now();
  const title = `Learning Test ${stamp}`;
  const courseSlug = `learning-test-${stamp}`;

  // Admin builds a draft course with one lesson. Drafts are visible to admins only.
  await signIn(page, "Google");
  await page.goto("/admin/courses/new");
  await page.getByLabel("Title").fill(title);
  await page.getByRole("button", { name: "Create Draft" }).click();
  await expect(page).toHaveURL(/\/admin\/courses\/[0-9a-f-]{36}$/);
  const courseAdminUrl = page.url();
  await page.getByPlaceholder("Section title, e.g. Getting Started").fill("Basics");
  await page.getByRole("button", { name: "Add Section" }).click();
  await page.getByPlaceholder("New lesson title").fill("Progress Lesson");
  await page.getByRole("button", { name: "Add Lesson" }).click();
  await expect(page).toHaveURL(/\/lessons\/[0-9a-f-]{36}$/);
  const lessonId = page.url().split("/").pop()!;
  await page.getByLabel("Lesson notes").fill("## Setup\n\nRun this:\n\n```ts\nconst answer: number = 42;\n```");
  await page.getByRole("button", { name: "Save Lesson" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Lesson saved." })).toBeVisible();

  // The player page.
  const lessonUrl = `/courses/${courseSlug}/lessons/progress-lesson`;
  await page.goto(lessonUrl);
  await expect(page.getByRole("heading", { name: "Progress Lesson", level: 1 })).toBeVisible();
  await expect(page.getByText("No video for this lesson")).toBeVisible();
  // Notes render as HTML with server-side highlighting, not raw Markdown.
  await expect(page.getByRole("heading", { name: "Setup" })).toBeVisible();
  await expect(page.locator(".lesson-notes pre.shiki")).toContainText("const answer");
  await expect(page.getByText("0/1 complete")).toBeVisible();

  await page.getByRole("button", { name: "Mark as Complete" }).click();
  await expect(page.getByRole("button", { name: "Completed" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1/1 complete")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Completed" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Course content" }).getByLabel("Completed")).toBeVisible();
  await page.screenshot({ path: "test-results/lesson-player.png", fullPage: true });

  // Undo, then let playback cross 90%: the API completes the lesson again.
  await page.getByRole("button", { name: "Completed" }).click();
  await expect(page.getByRole("button", { name: "Mark as Complete" })).toBeVisible();
  const early = await page.request.post("/api/progress", { data: { lessonId, positionSeconds: 40, durationSeconds: 100 } });
  expect(await early.json()).toMatchObject({ saved: true, completed: false });
  const late = await page.request.post("/api/progress", { data: { lessonId, positionSeconds: 91, durationSeconds: 100 } });
  expect(await late.json()).toMatchObject({ saved: true, completed: true });

  // Signed-out viewers aren't tracked, and students can't open a draft course's lessons.
  const anonymous = await browser.newContext();
  const anonymousSave = await anonymous.request.post("/api/progress", { data: { lessonId, positionSeconds: 10 } });
  expect(anonymousSave.status()).toBe(401);
  const anonymousSign = await anonymous.request.post("/api/media/sign", { data: { lessonId, url: "https://ik.imagekit.io/x/a.mp4" } });
  expect([403, 404, 503]).toContain(anonymousSign.status());
  await anonymous.close();

  const student = await browser.newContext();
  const studentPage = await student.newPage();
  await signIn(studentPage, "GitHub");
  await studentPage.goto(lessonUrl);
  await expect(studentPage.getByRole("heading", { name: /Page Not Found/ })).toBeVisible();
  await student.close();

  // Clean up the draft.
  await page.goto(courseAdminUrl);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete course" }).click();
  await expect(page).toHaveURL(/\/admin\/courses$/);
});
