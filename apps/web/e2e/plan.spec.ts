import { expect, test } from "@playwright/test";
import { openPlan, openSection, scrollsSideways } from "./helpers";

test.describe("the plan", () => {
  test("a ZIP code and a type of business give a Texas plan in every tab", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("ZIP code").fill("78701");
    await page.getByRole("combobox", { name: "Business type" }).click();
    await page.getByRole("option", { name: "LLC", exact: true }).click();
    // there is no button: the plan follows the form
    await expect(page.getByRole("heading", { name: "Austin, TX", level: 2 })).toBeVisible();
    // the list begins with the most local level; "All" shows every step
    await page.getByRole("tablist", { name: "Level" }).getByRole("tab").last().click();
    await expect(page.getByRole("tabpanel", { name: "Launch plan" })).toContainText("Texas");
    await expect(page.getByRole("checkbox", { name: /Texas Secretary of State/ }).first()).toBeVisible();

    await page.getByRole("tab", { name: /Obligations/ }).click();
    await expect(page.getByRole("button", { name: "Download .ics" })).toBeVisible();
    await expect(page.getByRole("tabpanel")).toContainText("Texas");

    await page.getByRole("tab", { name: /What if/ }).click();
    await expect(page.getByRole("tabpanel")).toContainText("Details you left blank");
  });

  test("the form fills in from the address and the address follows the form", async ({ page }) => {
    await openPlan(page, "?zip=78701&type=llc");
    await openSection(page, "Size");
    await page.getByLabel("Employees", { exact: true }).fill("12");
    await expect(page).toHaveURL(/employees=12/);
    await expect(page).toHaveURL(/zip=78701/);
  });

  test("the plan works as soon as the page opens, with no ZIP code, from the federal rules", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("tab", { name: /Launch plan/ })).toBeVisible();
    await expect(page.getByRole("tabpanel", { name: "Launch plan" })).toContainText("EIN");
  });

  test("a ZIP code that does not exist is said so, and the plan is not made", async ({ page }) => {
    await page.goto("/?zip=00000");
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: /Unknown ZIP/ })
        .first(),
    ).toBeVisible();
    await expect(page.getByRole("tab", { name: /Launch plan/ })).toHaveCount(0);
    await expect(page.getByLabel("ZIP code")).toHaveAttribute("aria-invalid", "true");
  });

  test("a ZIP code that is not finished keeps the federal plan and says nothing is wrong", async ({
    page,
  }) => {
    await page.goto("/?zip=787");
    await expect(page.getByRole("tab", { name: /Launch plan/ })).toBeVisible();
    await expect(page.getByLabel("ZIP code")).not.toHaveAttribute("aria-invalid", "true");
  });

  test("the profession is asked for only when the type or the industry needs it", async ({ page }) => {
    await openPlan(page, "?zip=78701&type=llc");
    await expect(page.getByRole("combobox", { name: "Profession" })).toHaveCount(0);
    await openPlan(page, "?zip=78701&type=pllc");
    await expect(page.getByRole("combobox", { name: "Profession" })).toBeVisible();
    // professional services by industry code
    await openPlan(page, "?zip=78701&type=llc&naics=5411");
    await expect(page.getByRole("combobox", { name: "Profession" })).toBeVisible();
  });

  test("the LLC tax choice is asked for only for an LLC", async ({ page }) => {
    await openPlan(page, "?zip=78701&type=llc");
    await openSection(page, "Tax");
    await expect(page.getByRole("combobox", { name: "LLC taxed as" })).toBeVisible();
    await openPlan(page, "?zip=78701&type=sole_proprietorship");
    await openSection(page, "Tax");
    await expect(page.getByRole("combobox", { name: "LLC taxed as" })).toHaveCount(0);
  });

  test("a formed business asks for its formation date, and a new one does not", async ({ page }) => {
    await openPlan(page, "?zip=78701&type=llc");
    await expect(page.getByRole("button", { name: /^Formation date/ })).toHaveCount(0);
    await openPlan(page, "?zip=78701&type=llc&formed=1");
    await openSection(page, "Dates");
    await expect(page.getByRole("button", { name: "Formation date", exact: true })).toBeVisible();
  });
});

test.describe("the tabs", () => {
  test("each tab shows its own content", async ({ page }) => {
    await openPlan(page);
    await expect(page.getByRole("tab", { name: /Launch plan/ })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: /Obligations/ }).click();
    await expect(page.getByRole("tab", { name: /Obligations/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("textbox", { name: "Search obligations" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Texas Secretary of State/ })).toHaveCount(0);
    await page.getByRole("tab", { name: /What if/ }).click();
    await expect(page.getByRole("textbox", { name: "Search obligations" })).toHaveCount(0);
    await page.getByRole("tab", { name: /Launch plan/ }).click();
    await expect(page.getByRole("checkbox").first()).toBeVisible();
  });

  test("the tabs can be reached and switched with the keyboard", async ({ page }) => {
    await openPlan(page);
    await page.getByRole("tab", { name: /Launch plan/ }).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("tab", { name: /Obligations/ })).toHaveAttribute("aria-selected", "true");
  });
});

test.describe("the obligations", () => {
  test.beforeEach(async ({ page }) => {
    await openPlan(page, "?zip=78701&type=llc&formed=1");
    await page.getByRole("tab", { name: /Obligations/ }).click();
  });

  test("the search narrows the list, and clearing it brings the list back", async ({ page }) => {
    const rows = page.getByRole("tabpanel").getByRole("heading", { level: 3 });
    const all = await rows.count();
    expect(all).toBeGreaterThan(2);
    await page.getByRole("textbox", { name: "Search obligations" }).fill("Franchise");
    await expect.poll(() => rows.count()).toBeLessThan(all);
    await expect(rows.first()).toContainText(/Franchise/i);
    await page.getByRole("textbox", { name: "Search obligations" }).fill("");
    await expect.poll(() => rows.count()).toBe(all);
  });

  test("a level filter keeps only that level, and the first level is chosen to begin with", async ({
    page,
  }) => {
    await openPlan(page, "?zip=78701&type=llc", { firstLevel: true });
    await page.getByRole("tab", { name: /Obligations/ }).click();
    const rows = page.getByRole("tabpanel").getByRole("heading", { level: 3 });
    const tabs = page.getByRole("tablist", { name: "Level" }).getByRole("tab");
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await expect(tabs.last()).toContainText(/^All/);
    await tabs.last().click();
    await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
    const all = await rows.count();
    await page.getByRole("tab", { name: /^Federal/ }).click();
    await expect(page.getByRole("tab", { name: /^Federal/ })).toHaveAttribute("aria-selected", "true");
    await expect.poll(() => rows.count()).toBeLessThan(all);
  });

  test("an item opens to its reason, authority and sources", async ({ page }) => {
    const item = page.getByRole("tabpanel").getByRole("heading", { level: 3 }).first().getByRole("button");
    if ((await item.getAttribute("aria-expanded")) !== "true") {
      await item.click();
    }
    const panel = page
      .getByRole("tabpanel")
      .getByRole("region", { name: (await item.getAttribute("aria-label")) ?? "", exact: true });
    await expect(panel).toContainText("Why it applies");
    await expect(panel).toContainText("Authority");
    await expect(panel).toContainText("Sources");
  });

  test("the calendar downloads as a calendar file with events in it", async ({ page }) => {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download .ics" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("business-deadlines.ics");
    const path = await file.path();
    const text = (await import("node:fs")).readFileSync(path, "utf8");
    expect(text).toContain("BEGIN:VCALENDAR");
    expect(text).toContain("BEGIN:VEVENT");
    expect(text.length).toBeGreaterThan(200);
  });
});

test.describe("what is kept", () => {
  test("a ticked launch step is still ticked after a reload", async ({ page }) => {
    await openPlan(page);
    const step = page.getByRole("checkbox", { name: /Obtain an Employer Identification Number/ });
    await step.check();
    await expect(step).toBeChecked();
    await page.reload();
    // the level is not kept: the list begins with its first level again
    await page.getByRole("tablist", { name: "Level" }).getByRole("tab").last().click();
    await expect(
      page.getByRole("checkbox", { name: /Obtain an Employer Identification Number/ }),
    ).toBeChecked();
  });
});

for (const [name, viewport] of [
  ["phone", { width: 375, height: 800 }],
  ["desktop", { width: 1280, height: 800 }],
] as const) {
  test.describe(`on a ${name}`, () => {
    test.use({ viewport });

    for (const [tab, query] of [
      ["Launch plan", "?zip=78701&type=llc"],
      ["Obligations", "?zip=78701&type=llc"],
      ["What if", "?zip=78701&type=llc"],
      ["Launch plan", "?zip=94105&type=pllc&employees=40&payroll=900000&sells=1&food=1&formed=1"],
    ] as const) {
      test(`the ${tab} tab of ${query} does not scroll the page sideways`, async ({ page }) => {
        await openPlan(page, query);
        await page.getByRole("tab", { name: new RegExp(tab) }).click();
        expect(await scrollsSideways(page)).toBe(false);
      });
    }

    test("the tab row is one line", async ({ page }) => {
      await openPlan(page);
      const boxes = await page
        .getByRole("tablist")
        .first()
        .getByRole("tab")
        .evaluateAll((tabs) => tabs.map((t) => t.getBoundingClientRect().top));
      expect(new Set(boxes.map(Math.round)).size).toBe(1);
    });
  });
}
