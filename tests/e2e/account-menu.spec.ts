import { expect, test, type Page } from "@playwright/test";

// The header's account slot: Sign In when signed out, an avatar menu when signed in.

async function signIn(page: Page) {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await page.getByRole("link", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/account$/);
}

test("the avatar menu works by keyboard, links where it says, and signs out", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("banner");
  await expect(banner.getByRole("link", { name: "Sign In" })).toBeVisible();

  await signIn(page);
  await page.goto("/");
  const trigger = banner.getByRole("button", { name: /^Account menu for / });
  await expect(trigger).toBeVisible();
  await expect(banner.getByText("Account", { exact: true })).toHaveCount(0);

  // Keyboard: Enter opens on the first item, arrows move, Esc closes and returns focus.
  await trigger.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(menu.locator("[role=menuitem]:focus")).toHaveCount(1);
  await page.keyboard.press("ArrowDown");
  await expect(menu.locator("[role=menuitem]:focus")).toBeVisible();
  await page.keyboard.press("End");
  await expect(menu.getByRole("menuitem", { name: "Sign Out" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  // Who you are, then the shortcuts. A student sees no Admin item.
  await trigger.click();
  await expect(menu.getByText("@example.test")).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Admin" })).toHaveCount(0);
  await menu.getByRole("menuitem", { name: "Account & Billing" }).click();
  await expect(page).toHaveURL(/\/account$/);

  // A click outside closes it.
  await page.goto("/");
  await trigger.click();
  await page.mouse.click(10, 400);
  await expect(menu).toBeHidden();

  // Sign Out from the menu ends the session.
  await trigger.click();
  await menu.getByRole("menuitem", { name: "Sign Out" }).click();
  await expect(banner.getByRole("link", { name: "Sign In" })).toBeVisible();
  await page.goto("/account");
  await expect(page).toHaveURL(/\/auth\/sign-in$/);
});

test("on a phone the page links live in the menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/courses/systems-rust");
  await page.getByRole("button", { name: "Site menu" }).click();
  await page.getByRole("menuitem", { name: "FAQ" }).click();
  await expect(page).toHaveURL(/\/#faq$/);

  await signIn(page);
  await page.goto("/");
  await page.getByRole("button", { name: /^Account menu for / }).click();
  await expect(page.getByRole("menuitem", { name: "Licenses" })).toBeVisible();
});
