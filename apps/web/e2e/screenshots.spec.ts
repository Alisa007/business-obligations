import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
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

const PAGES = [
  ["empty", "/"],
  ["plan", "?zip=78701&type=llc&formed=1&employees=3"],
] as const;

for (const scheme of ["light", "dark"] as const) {
  for (const [device, viewport] of [
    ["desktop", { width: 1280, height: 900 }],
    ["phone", { width: 375, height: 800 }],
  ] as const) {
    test.describe(`${scheme} ${device}`, () => {
      test.use({ colorScheme: scheme, viewport });

      for (const [name, query] of PAGES) {
        test(`${name} page looks the same`, async ({ page }) => {
          await page.emulateMedia({ reducedMotion: "reduce" });
          if (name === "empty") {
            await page.goto("/");
            await expect(page.getByRole("combobox", { name: "Business type" })).toBeVisible();
          } else {
            await openPlan(page, query);
            await openSection(page, "Size");
          }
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
