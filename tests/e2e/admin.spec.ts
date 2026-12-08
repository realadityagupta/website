import { expect, test, type Page } from "@playwright/test";

// Grace (fake Google) is listed in ADMIN_EMAILS in playwright.config.ts. Gil (fake GitHub) is not.
async function signIn(page: Page, provider: "Google" | "GitHub") {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: `Continue with ${provider}` }).click();
  await page.getByRole("link", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/account$/);
}

test("signed-out visitors are sent to sign-in", async ({ page }) => {
  await page.goto("/admin/courses");
  await expect(page).toHaveURL(/\/auth\/sign-in$/);
});

test("a signed-in student gets a 404, not the admin", async ({ page }) => {
  await signIn(page, "GitHub");
  // The admin streams, so the status line is sent before the check finishes.
  // What matters is that the not-found page renders and no admin UI does.
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: /Page Not Found/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Admin" })).toHaveCount(0);
  await expect(page.getByText("Welcome back")).toHaveCount(0);
});

test("an admin builds a course: details, sections, lessons, ordering, then deletes the draft", async ({ page }) => {
  const title = `Playwright Course ${Date.now()}`;
  await signIn(page, "Google");

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  await expect(page.getByText("Uploads aren't configured yet")).toBeVisible();
  await page.screenshot({ path: "test-results/admin-overview.png", fullPage: true });

  // Validation errors come back on the field.
  await page.getByRole("link", { name: "New Course" }).first().click();
  await page.getByRole("button", { name: "Create Draft" }).click();
  await expect(page.getByText("Give the course a title")).toBeVisible();

  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Outcome").fill("Ship a real service.");
  await page.getByLabel("Price (USD)").fill("29");
  await page.getByRole("button", { name: "Create Draft" }).click();
  await expect(page).toHaveURL(/\/admin\/courses\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();

  // Publishing is blocked until the checklist is complete.
  await page.getByRole("button", { name: "Publish Course" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "before publishing" })).toContainText("a thumbnail");

  // Sections and lessons.
  await page.getByPlaceholder("Section title, e.g. Getting Started").fill("Foundations");
  await page.getByRole("button", { name: "Add Section" }).click();
  await expect(page.getByRole("heading", { name: "Foundations" })).toBeVisible();
  await page.getByPlaceholder("Section title, e.g. Getting Started").fill("Going Further");
  await page.getByRole("button", { name: "Add Section" }).click();
  await expect(page.getByRole("heading", { name: "Going Further" })).toBeVisible();

  await page.getByRole("button", { name: "Move section up" }).nth(1).click();
  await expect(page.locator("h3").first()).toHaveText("Going Further");

  await page.getByPlaceholder("New lesson title").first().fill("Hello, World");
  await page.getByRole("button", { name: "Add Lesson" }).first().click();
  await expect(page).toHaveURL(/\/lessons\/[0-9a-f-]{36}$/);
  // Next keeps the previous page mounted but hidden, so only count visible matches.
  await expect(page.getByText("Uploads are off until the ImageKit keys").filter({ visible: true })).toBeVisible();

  await page.getByLabel("Lesson notes").fill("## Welcome\n\n```ts\nconsole.log('hi')\n```");
  await page.getByLabel("Free preview").check();
  await page.getByRole("button", { name: "Save Lesson" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Lesson saved." })).toBeVisible();
  await page.screenshot({ path: "test-results/admin-lesson.png", fullPage: true });

  await page.getByRole("link", { name: title }).click();
  await expect(page.getByRole("link", { name: "Hello, World" })).toBeVisible();
  await expect(page.getByText("Preview", { exact: true })).toBeVisible();
  await page.screenshot({ path: "test-results/admin-course.png", fullPage: true });

  // Clean up: a never-published draft can be deleted.
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete course" }).click();
  await expect(page).toHaveURL(/\/admin\/courses$/);
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
});
