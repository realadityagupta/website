import { expect, test } from "@playwright/test";

// "Find Your Plan": for every answer, the recommendation is the cheapest plan
// shown, and its button leads to that plan.

const ctaFor: Record<string, { label: string; href: RegExp }> = {
  "Single Course": { label: "Choose a Course", href: /#courses$/ },
  "All-Access": { label: "Get All-Access", href: /\/checkout\?kind=monthly$/ },
  Lifetime: { label: "Get Lifetime", href: /\/checkout\?kind=lifetime$/ },
};

const dollars = (text: string) => Number(text.replace(/[^0-9.]/g, ""));

test("every answer recommends the cheapest plan, with the matching button", async ({ page }) => {
  await page.goto("/#licenses", { waitUntil: "networkidle" });
  const finder = page.locator("[aria-live=polite]").filter({ hasText: "Recommended for you", visible: true });
  await finder.scrollIntoViewIfNeeded();

  for (const courses of ["1", "2–4", "5+"]) {
    for (const duration of ["A few weeks", "A few months", "A year or more"]) {
      await page.getByRole("radio", { name: courses, exact: true }).filter({ visible: true }).check({ force: true });
      await page.getByRole("radio", { name: duration, exact: true }).filter({ visible: true }).check({ force: true });
      const costs = finder.getByRole("list", { name: "What each plan would cost you" }).locator("li");
      await page.waitForTimeout(800); // the numbers count up for 600ms
      const rows = (await costs.allInnerTexts()).map((row) => ({ name: row.split("\n")[0], cost: dollars(row.split("\n").at(-1)!) }));
      const cheapest = Math.min(...rows.map((row) => row.cost));

      const name = (await finder.locator("p.text-heading").innerText()).trim();
      const recommended = rows.find((row) => name.startsWith(row.name));
      expect(recommended?.cost, `${courses} courses, ${duration}`).toBe(cheapest);
      const cta = finder.getByRole("link", { name: ctaFor[name].label });
      await expect(cta).toHaveAttribute("href", ctaFor[name].href);
    }
  }
});
