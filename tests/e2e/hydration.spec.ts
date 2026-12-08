import { expect, test } from "@playwright/test";

// Direct loads of nested admin pages must hydrate cleanly: the sidebar marks
// the active section, and server and browser must agree on which one it is.
test("admin pages hydrate without mismatches and mark the right nav item", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) errors.push(message.text().slice(0, 200));
  });

  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.getByRole("link", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.goto("/admin/courses/new");
  await page.getByLabel("Title").fill(`Hydration Test ${Date.now()}`);
  await page.getByRole("button", { name: "Create Draft" }).click();
  await expect(page).toHaveURL(/\/admin\/courses\/[0-9a-f-]{36}$/);
  const courseUrl = page.url();

  for (const [url, active] of [
    [courseUrl, "Courses"],
    ["/admin/courses", "Courses"],
    ["/admin", "Overview"],
  ] as const) {
    await page.goto(url);
    const nav = page.getByRole("navigation", { name: "Admin" });
    await expect(nav.getByRole("link", { name: active })).toHaveAttribute("aria-current", "page");
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
  }
  expect(errors).toEqual([]);

  await page.goto(courseUrl);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete course" }).click();
  await expect(page).toHaveURL(/\/admin\/courses$/);
});
