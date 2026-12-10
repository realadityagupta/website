import { expect, test } from "@playwright/test";

// The footer reaches every policy page, each page renders its contents list,
// and the footer marks the page you're on. Read-only: no data is written.

const pages = [
  { link: "Terms", path: "/terms", heading: /Terms of\s+Service/ },
  { link: "Privacy", path: "/privacy", heading: /Privacy\s+Policy/ },
  { link: "Refunds", path: "/refunds", heading: /Refund\s+Policy/ },
];

for (const { link, path, heading } of pages) {
  test(`footer link "${link}" opens ${path}`, async ({ page }) => {
    await page.goto("/");
    const legal = page.getByRole("contentinfo").getByRole("navigation", { name: "Legal" });
    await legal.getByRole("link", { name: link, exact: true }).click();

    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.getByText("The Short Version")).toBeVisible();

    // Every contents entry jumps to a section that exists.
    const contents = page.getByRole("navigation", { name: "On this page" }).getByRole("link");
    for (const href of await contents.evaluateAll((links) => links.map((a) => a.getAttribute("href")))) {
      await expect(page.locator(href!)).toHaveCount(1);
    }

    // The footer marks the current policy.
    await expect(page.getByRole("contentinfo").getByRole("link", { name: link, exact: true })).toHaveAttribute("aria-current", "page");
  });
}

test('footer link "Contact" opens the contact page with the support address', async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("navigation", { name: "Legal" }).getByRole("link", { name: "Contact", exact: true }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Get in\s+Touch/);
  await expect(page.getByRole("link", { name: "Open Email App" })).toHaveAttribute("href", /^mailto:/);
  await expect(page.getByRole("button", { name: "Copy Address" })).toBeVisible();
});

test("the policy switcher moves between the three pages, and no placeholders are left", async ({ page }) => {
  await page.goto("/terms");
  const switcher = page.getByRole("navigation", { name: "Policies" });
  await expect(switcher.getByRole("link", { name: "Terms" })).toHaveAttribute("aria-current", "page");
  for (const [label, heading] of [["Privacy", /Privacy\s+Policy/], ["Refunds", /Refund\s+Policy/], ["Terms", /Terms of\s+Service/]] as const) {
    await switcher.getByRole("link", { name: label }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(switcher.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
    // Next keeps the previous page mounted but hidden, so read the visible one.
    const text = (await page.locator("main:visible").textContent()) ?? "";
    // Terms and Privacy name the confirmed operator; no page has leftover template text.
    if (label !== "Refunds") expect(text).toContain("Aditya Gupta");
    expect(text).not.toMatch(/\[(OPERATOR|COUNTRY|CITY|YOUR)[^\]]*\]|the Meridian team|email address and password|Resend/);
  }
});

test("the sign-in page's Terms link no longer 404s", async ({ page }) => {
  const response = await page.goto("/terms");
  expect(response?.status()).toBe(200);
});
