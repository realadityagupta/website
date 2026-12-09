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

// The landing page streams personal parts (library, plan buttons, plan finder)
// over a public shell. Signed out and signed in, it must hydrate cleanly, and
// the plan finder's pills must stay usable after the stream lands.
test("the landing page hydrates cleanly signed out and signed in", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat|didn't match/i.test(message.text())) errors.push(message.text().slice(0, 200));
  });
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 200)));

  const checkLanding = async () => {
    await page.goto("/#licenses", { waitUntil: "networkidle" });
    const months = page.getByRole("radio", { name: "A few months", exact: true }).filter({ visible: true });
    await expect(months).toHaveCount(1);
    await expect(months).toBeChecked();
    await page.getByRole("radio", { name: "A year or more", exact: true }).filter({ visible: true }).check({ force: true });
    await expect(months).not.toBeChecked();
  };

  await checkLanding();
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await page.getByRole("link", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await checkLanding();
  expect(errors).toEqual([]);
});
