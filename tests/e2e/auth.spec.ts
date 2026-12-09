import { expect, test, type Page } from "@playwright/test";

const providers = [
  { id: "google", button: "Continue with Google", name: "Grace Google", email: "grace@example.test" },
  { id: "github", button: "Continue with GitHub", name: "Gil Hubbard", email: "gil@example.test" },
] as const;

// Next.js also renders an empty role="alert" route announcer, so match the one with text.
const errorAlert = (page: Page) => page.getByRole("alert").filter({ hasText: /\S/ });

const buttons = (page: Page) => [
  page.getByRole("button", { name: "Continue with Google" }),
  page.getByRole("button", { name: "Continue with GitHub" }),
];

test("a signed-out visitor to /account is sent to sign-in without seeing account details", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/auth\/sign-in$/);
  await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  await expect(page.getByText("@example.test")).toHaveCount(0);
});

for (const provider of providers) {
  test(`${provider.id}: sign in, survive a reload, then sign out`, async ({ page }) => {
    await page.goto("/auth/sign-in");
    await page.getByRole("button", { name: provider.button }).click();

    // The fake consent screen stands in for Google or GitHub.
    await expect(page.getByRole("heading", { name: `Fake ${provider.id} consent` })).toBeVisible();
    await page.getByRole("link", { name: "Allow" }).click();

    // The proxy exchanges the verifier, then the account page shows this identity.
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole("heading", { name: provider.name })).toBeVisible();
    await expect(page.getByText(provider.email)).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: provider.name })).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("banner").getByRole("button", { name: `Account menu for ${provider.name}` })).toBeVisible();

    await page.goto("/account");
    await page.getByRole("button", { name: "Sign Out" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("banner").getByRole("link", { name: "Sign In" })).toBeVisible();

    // The session is gone on the server too, not just hidden in the UI.
    await page.goto("/account");
    await expect(page).toHaveURL(/\/auth\/sign-in$/);
  });
}

test("denying consent returns to sign-in with an accessible error, and retry works", async ({ page }) => {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.getByRole("link", { name: "Deny" }).click();

  await expect(page).toHaveURL(/\/auth\/sign-in/);
  await expect(errorAlert(page)).toContainText("cancelled or access wasn't granted");
  await expect(page).not.toHaveURL(/error=/);
  for (const button of buttons(page)) await expect(button).toBeEnabled();

  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect(page.getByRole("heading", { name: "Fake github consent" })).toBeVisible();
});

test("a failure to start sign-in shows an alert and allows another attempt", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/auth/sign-in/social", async (route) => {
    attempts += 1;
    await route.fulfill({ status: 503, contentType: "application/json", body: '{"message":"unavailable"}' });
  });

  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(errorAlert(page)).toContainText("Couldn't start sign-in");
  for (const button of buttons(page)) await expect(button).toBeEnabled();

  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect.poll(() => attempts).toBe(2);
  await expect(errorAlert(page)).toBeVisible();
});
