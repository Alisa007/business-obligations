import { expect, type Page } from "@playwright/test";

/**
 * Opens the playground at `query` (a link to a filled-in form) and waits for the plan to appear. The lists begin with
 * their first level (the most local one); unless `firstLevel` is set, "All" is chosen so every step and obligation shows.
 */
export async function openPlan(page: Page, query = "?zip=78701&type=llc", { firstLevel = false } = {}) {
  await page.goto(`/${query}`);
  await expect(page.getByRole("tab", { name: /Launch plan/ })).toBeVisible();
  if (!firstLevel) {
    const levels = page.getByRole("tablist", { name: "Level" }).getByRole("tab");
    // a plan with one level has no choice to make
    if (await levels.last().isVisible()) {
      await levels.last().click();
    }
  }
}

/** Opens the section of the form called `title` (the ones with an answer in them are open already). */
export async function openSection(page: Page, title: string) {
  const button = page.getByRole("button", {
    name: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( \\(\\d+\\))?$`),
  });
  if ((await button.getAttribute("aria-expanded")) !== "true") {
    await button.click();
  }
}

/** Whether the page scrolls sideways. */
export const scrollsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
