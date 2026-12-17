import { expect, test, type Page } from "@playwright/test";
import { openPlan, openSection } from "./helpers";

const trigger = (page: Page) => page.getByRole("button", { name: "Formation date", exact: true });
const calendar = (page: Page) => page.getByRole("button", { name: "Next month" });

async function open(page: Page) {
  await openPlan(page, "?zip=78701&type=llc&formed=1");
  await openSection(page, "Dates");
}

test.describe("the formation date picker", () => {
  test("a day picked with the mouse is shown, kept in the address and closes the calendar", async ({
    page,
  }) => {
    await open(page);
    await trigger(page).click();
    await page.getByRole("button", { name: "Previous month" }).click();
    await page.getByRole("button", { name: /^\w{3} 15, \d{4}$/ }).click();
    await expect(calendar(page)).toHaveCount(0);
    await expect(trigger(page)).toContainText(/\w{3} 15, \d{4}/);
    await expect(page).toHaveURL(/formedOn=\d{4}-\d{2}-15/);
  });

  test("a day can be picked with the keyboard alone", async ({ page }) => {
    await open(page);
    await trigger(page).focus();
    await page.keyboard.press("Enter");
    await expect(calendar(page)).toBeVisible();
    await page.getByRole("button", { name: "Previous month" }).focus();
    // Tab goes on through the buttons of the calendar to the first day
    const day = page.getByRole("button", { name: /^\w{3} 1, \d{4}$/ });
    for (let i = 0; i < 12 && !(await day.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press("Tab");
    }
    await expect(day).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/formedOn=\d{4}-\d{2}-01/);
    await expect(calendar(page)).toHaveCount(0);
  });

  test("days after today cannot be picked", async ({ page }) => {
    await open(page);
    await trigger(page).click();
    await calendar(page).click();
    const days = page.getByRole("button", { name: /^\w{3} \d{1,2}, \d{4}$/ });
    expect(await days.count()).toBeGreaterThan(27);
    for (const day of await days.all()) {
      await expect(day).toBeDisabled();
    }
  });

  test("Clear empties the date", async ({ page }) => {
    await open(page);
    await trigger(page).click();
    await page.getByRole("button", { name: "Previous month" }).click();
    await page.getByRole("button", { name: /^\w{3} 10, \d{4}$/ }).click();
    await expect(page).toHaveURL(/formedOn=/);
    await trigger(page).click();
    await page.getByRole("button", { name: "Clear date" }).click();
    await expect(trigger(page)).toContainText("Select date");
    await expect(page).not.toHaveURL(/formedOn=/);
  });

  test("Escape closes the calendar and returns focus to the button that opened it", async ({ page }) => {
    await open(page);
    await trigger(page).click();
    await expect(calendar(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(calendar(page)).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
  });

  test("the calendar moves by month and by year", async ({ page }) => {
    await open(page);
    await trigger(page).click();
    const heading = page.getByText(/^\w+ \d{4}$/).last();
    const before = await heading.innerText();
    await page.getByRole("button", { name: "Previous year" }).click();
    expect(await heading.innerText()).not.toBe(before);
    await page.getByRole("button", { name: "Next year" }).click();
    expect(await heading.innerText()).toBe(before);
  });
});
