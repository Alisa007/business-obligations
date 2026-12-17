import { expect, test } from "@playwright/test";
import { openPlan } from "./helpers";

// bo.test is this computer under another name: analytics is always off on "localhost", so only a real host name shows
// that it is off because no key was given.
test.use({ baseURL: "http://bo.test:4173" });

test("with no analytics key, nothing leaves the page for another host, and nothing is stored", async ({
  page,
  context,
}) => {
  const hosts = new Set<string>();
  page.on("request", (request) => hosts.add(new URL(request.url()).host));
  await openPlan(page, "?zip=78701&type=llc&employees=3");
  await page.getByRole("tab", { name: /Obligations/ }).click();
  await page.getByRole("button", { name: "Download .ics" }).click();
  await page.waitForLoadState("networkidle");
  expect([...hosts]).toEqual(["bo.test:4173"]);
  expect(await context.cookies()).toEqual([]);
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.filter((key) => key.startsWith("ph_"))).toEqual([]);
  // and the page does not say it records anything
  await expect(page.getByText(/records usage with PostHog/)).toHaveCount(0);
});
