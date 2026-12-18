import { existsSync, readdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { openPlan, openSection } from "./helpers";

// Pictures of the page, to see a change in how it looks. Each system keeps its own pictures (the file names end in
// "-linux" or "-darwin"), because fonts are drawn differently. The ones the "End-to-end tests" workflow checks are the
// Linux ones (run it with "update-screenshots" to make new ones). To make or update them on your own computer, run
// `npm run screenshots:update -w @business-obligations/web` after `npm run build:web`. Anything but Linux gets a looser
// comparison, as text and edges are drawn a little differently from one computer to the next. Only the page's own look is
// compared: today's date moves, so what it prints is hidden.
const LINUX = process.platform === "linux";
// Until the first pictures are made on this system there is nothing to compare with (and a missing picture fails the test).
const PICTURES = new URL("screenshots.spec.ts-snapshots/", import.meta.url);
const hasPictures =
  existsSync(PICTURES) && readdirSync(PICTURES).some((f) => f.endsWith(`-${process.platform}.png`));
test.skip(!process.env.UPDATE_SCREENSHOTS && !hasPictures, `no pictures made on ${process.platform} yet`);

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
      await expect(page.getByRole("tabpanel")).toContainText("Inputs you left at their defaults");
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
            maxDiffPixelRatio: LINUX ? 0.01 : 0.03,
            threshold: LINUX ? 0.2 : 0.3,
            animations: "disabled",
          });
        });
      }
    });
  }
}
