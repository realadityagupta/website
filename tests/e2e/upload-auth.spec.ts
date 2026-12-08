import { expect, test } from "@playwright/test";

async function signIn(page: import("@playwright/test").Page, provider: "Google" | "GitHub") {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: `Continue with ${provider}` }).click();
  await page.getByRole("link", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/account$/);
}

// The uploader calls this with fetch(), so every answer must be JSON, never a redirect.
test("upload signing answers with JSON for every kind of caller", async ({ page, request }) => {
  const anonymous = await request.post("/api/admin/uploads/auth", { maxRedirects: 0 });
  expect(anonymous.status()).toBe(401);
  expect((await anonymous.json()).error).toMatch(/session/);

  await signIn(page, "GitHub");
  const student = await page.request.post("/api/admin/uploads/auth", { maxRedirects: 0 });
  expect(student.status()).toBe(403);
  await page.context().clearCookies();

  await signIn(page, "Google");
  // Same call the uploader makes, from the admin's page.
  await page.goto("/admin");
  const result = await page.evaluate(async () => {
    const response = await fetch("/api/admin/uploads/auth", { method: "POST" });
    return { status: response.status, body: await response.json() };
  });
  // The test server has no ImageKit keys, so a signed-in admin gets the "not configured" answer.
  expect(result).toEqual({ status: 503, body: { error: expect.stringMatching(/ImageKit/) } });
});
