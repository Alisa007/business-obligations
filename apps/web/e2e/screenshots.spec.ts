import { existsSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { openPlan, openSection } from "./helpers";

// Pictures of the page, to see a change in how it looks. The pictures are made on Linux, by the "End-to-end tests"
// workflow (run it with "update-screenshots" to make new ones); one made on another system differs in its fonts and is
// not compared. Only the page's own look is compared: today's date moves, so what it prints is hidden.
test.skip(process.platform !== "linux", "the pictures are made on Linux");
// Until the first pictures are made there is nothing to compare with (and a missing picture fails the test).
test.skip(
  !process.env.UPDATE_SCREENSHOTS && !existsSync(new URL("screenshots.spec.ts-snapshots", import.meta.url)),
  "no pictures made yet",
);

type Shot = readonly [name: string, show: (page: Page) => Promise<void>];

const PLAN = "?zip=78701&type=llc&formed=1&employees=3";
const tab = (page: Page, name: RegExp) => page.getByRole("tab", { name }).click();

const SHOTS: readonly Shot[] = [
  [
    "empty",
    async (page) => {
      await page.goto("/");
      await expect(page.getByRole("combobox", { name: "Business type" })).toBeVisible();
    },
  ],
  [
    "plan",
    async (page) => {
      await openPlan(page, PLAN);
      await openSection(page, "Size");
    },
  ],
  [
    "obligations",
    async (page) => {
      await openPlan(page, PLAN);
      await tab(page, /Obligations/);
      await expect(page.getByRole("textbox", { name: "Search obligations" })).toBeVisible();
    },
  ],
  [
    "what-if",
    async (page) => {
      await openPlan(page, PLAN);
      await tab(page, /What if/);
      await expect(page.getByRole("tabpanel")).toContainText("Details you left blank");
    },
  ],
  [
    "money-and-details",
    async (page) => {
      await openPlan(page, PLAN);
      await openSection(page, "Money (USD)");
      await openSection(page, "Details");
      await expect(page.getByRole("checkbox", { name: /unincorporated/i })).toBeVisible();
    },
  ],
  [
    "level-filter",
    async (page) => {
      await openPlan(page, PLAN);
      await tab(page, /Obligations/);
      const levels = page.getByRole("tablist", { name: "Level" });
      await expect(levels).toBeVisible();
      // the first level is chosen to begin with, and "All" is the last one
      await expect(levels.getByRole("tab").first()).toHaveAttribute("aria-selected", "true");
      await levels.getByRole("tab").last().click();
    },
  ],
  [
    "conditionally-applicable",
    async (page) => {
      await openPlan(page, PLAN);
      await page.getByRole("tablist", { name: "Level" }).getByRole("tab").last().click();
      const heading = page.getByRole("heading", { name: "Conditionally applicable" });
      await heading.scrollIntoViewIfNeeded();
      await expect(heading).toBeVisible();
    },
  ],
  [
    "profession",
    async (page) => {
      await openPlan(page, "?zip=78701&type=pllc");
      await expect(page.getByRole("combobox", { name: "Profession" })).toBeVisible();
    },
  ],
  [
    "san-francisco-restaurant",
    async (page) => {
      await openPlan(page, "?zip=94103&type=llc&naics=722511&employees=5");
      await expect(page.getByRole("tabpanel", { name: "Launch plan" })).toBeVisible();
    },
  ],
  [
    "los-angeles-retail",
    async (page) => {
      await openPlan(page, "?zip=90012&type=llc&naics=448140&employees=2");
      await tab(page, /Obligations/);
      await expect(page.getByRole("textbox", { name: "Search obligations" })).toBeVisible();
    },
  ],
  [
    "unknown-zip",
    async (page) => {
      await page.goto("/?zip=00000");
      await expect(page.getByRole("alert").first()).toBeVisible();
    },
  ],
];

for (const scheme of ["light", "dark"] as const) {
  for (const [device, viewport] of [
    ["desktop", { width: 1280, height: 900 }],
    ["mobile", { width: 375, height: 800 }],
  ] as const) {
    test.describe(`${scheme} ${device}`, () => {
      test.use({ colorScheme: scheme, viewport });

      for (const [name, show] of SHOTS) {
        test(`${name} page looks the same`, async ({ page }) => {
          await page.emulateMedia({ reducedMotion: "reduce" });
          await show(page);
          await expect(page).toHaveScreenshot(`${name}-${scheme}-${device}.png`, {
            // dates and "in N days" change every day
            mask: [page.getByText(/\b\d{4}\b|in \d+ days/)],
            maxDiffPixelRatio: 0.01,
            animations: "disabled",
          });
        });
      }
    });
  }
}
