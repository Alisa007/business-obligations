import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";

import { es } from "../src/locales/es";

const opts = { asOf: "2026-12-20" };
const profile = (city: string, county: string, details: Partial<BusinessProfile> = {}): BusinessProfile => ({
  city,
  county,
  state: "OR",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  ...details,
});
const item = (p: BusinessProfile, title: string) => evaluate(p, opts).items.find((x) => x.title === title);

it.each([
  ["Bend", "Deschutes", "Class A", "bend.municipal.codes"],
  ["Beaverton", "Washington", "depends on the type of business", "beavertonoregon.gov"],
])("uses %s zoning when the profile is an in-city home business", (city, county, text, domain) => {
  const title = `Check ${city} home business zoning`;
  const home = profile(city, county, { homeBased: true });
  expect(item(home, title)).toMatchObject({ description: expect.stringContaining(text), kind: "prompt" });
  expect(new URL(item(home, title)?.url?.[0] ?? "https://invalid.example").hostname).toBe(domain);
  expect(item({ ...home, homeBased: false }, title)).toBeUndefined();
  expect(item({ ...home, inUnincorporatedArea: true }, title)).toBeUndefined();
});

it.each([
  ["Medford", "Jackson", "first day of that same month"],
  ["Beaverton", "Washington", "annual license fee is due January 31"],
  ["Tigard", "Washington", "Renewal fees are due January 1"],
])("exposes %s licensing with the right recurrence guidance", (city, county, text) => {
  const p = profile(city, county);
  const title = `Get and renew the ${city} business license`;
  expect(item(p, title)?.description).toContain(text);
  expect(item(p, title)?.nextDue).toBeUndefined();
  expect(item(p, `Review applicable local licenses and permits in ${city}`)).toBeUndefined();
  expect(
    buildCalendar(p, { from: "2026-12-20", to: "2028-02-01" }).events.find((x) => x.title === title),
  ).toBeUndefined();
});

it("separates the Gresham food cart site approval from a restaurant license", () => {
  const title = "Check Gresham food cart site approval";
  expect(item(profile("Gresham", "Multnomah", { activities: ["food-truck"] }), title)?.description).toContain(
    "more than four hours",
  );
  expect(item(profile("Gresham", "Multnomah", { naics: "722511" }), title)).toBeUndefined();
});

it("separates Hillsboro short stays from long leases and conventional hotels", () => {
  const title = "Check Hillsboro short-term rental approval";
  expect(
    item(profile("Hillsboro", "Washington", { activities: ["short-term-rental"] }), title)?.description,
  ).toContain("owner-on-site");
  expect(item(profile("Hillsboro", "Washington", { activities: ["hotel"] }), title)).toBeUndefined();
});

it("keeps the Medford city reporting program separate from state lodging tax", () => {
  const title = "Check Medford lodging tax registration and monthly returns";
  const p = profile("Medford", "Jackson", { activities: ["short-term-rental"] });
  expect(item(p, title)?.description).toMatch(/15 calendar days.*last day of the following month/);
  expect(item(profile("Medford", "Jackson"), title)).toBeUndefined();
  expect(item(profile("Ashland", "Jackson", { activities: ["short-term-rental"] }), title)).toBeUndefined();
});

it("explains the distinct SHS annual reconciliation without inventing an event", () => {
  const p = profile("Portland", "Multnomah", { employeeCount: 3 });
  const shp = evaluate(p, opts).items.find((x) => x.title.includes("Metro Supportive Housing Services"));
  expect(shp?.description).toMatch(/WSHS-AR by January 31, or within 30 days of final payroll/);
  expect(
    buildCalendar(p, { from: "2027-01-01", to: "2027-02-03" }).events.some((e) =>
      e.title.includes("WSHS-AR"),
    ),
  ).toBe(false);
});

it("localizes the new Oregon pathways and does not translate official URLs", () => {
  const home = profile("Bend", "Deschutes", { homeBased: true });
  const lodging = profile("Medford", "Jackson", { activities: ["short-term-rental"] });
  const bend = localize(evaluate(home, opts), es).items.find(
    (x) => x.title === "Verifique las normas para negocios en casa en Bend",
  );
  expect(bend?.description).toContain("no requieren aprobación");
  expect(new URL(bend?.url?.[0] ?? "https://invalid.example").hostname).toBe("bend.municipal.codes");
  expect(
    localize(evaluate(lodging, opts), es).items.some((x) => x.description.includes("15 días naturales")),
  ).toBe(true);
});

it("uses a specialty Medford license for short stays instead of the general license", () => {
  const p = profile("Medford", "Jackson", { activities: ["short-term-rental"] });
  const permit = item(p, "Get the Medford vacation rental license");
  expect(permit?.description).toContain("fire safety affidavit");
  expect(item(p, "Get and renew the Medford business license")).toBeUndefined();
  expect(item(profile("Medford", "Jackson"), "Get the Medford vacation rental license")).toBeUndefined();
});
