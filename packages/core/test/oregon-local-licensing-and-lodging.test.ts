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
const get = (p: BusinessProfile, title: string) => evaluate(p, opts).items.find((x) => x.title === title);

it("keeps the Oregon county property return deadline on the next workday and does not assume a portal", () => {
  const p = profile("Medford", "Jackson");
  const title = "File Jackson County business personal property return";
  expect(get(p, title)?.description).toContain("next business day");
  expect(get(p, title)?.description).not.toMatch(/March 16|eNoticesOnline/);
  expect(
    buildCalendar(p, { from: "2031-03-14", to: "2031-03-18" })
      .events.filter((e) => e.title === title)
      .map((e) => e.date),
  ).toEqual(["2031-03-17"]);
});

it.each([
  [
    "Albany",
    "Linn",
    "Check Albany lodging tax registration and monthly filing",
    "15th of the following month",
    "albanyoregon.gov",
  ],
  [
    "Gresham",
    "Multnomah",
    "Check Gresham lodging tax registration and quarterly filing",
    "last day of the month after each quarter",
    "greshamoregon.gov",
  ],
  [
    "Beaverton",
    "Washington",
    "Check Washington County lodging tax and city returns",
    "Beaverton (4%)",
    "washingtoncountyor.gov",
  ],
])("separates %s lodging tax from state tax and protects scope", (city, county, title, details, source) => {
  const p = profile(city, county);
  expect(get(p, title)).toBeUndefined();
  const lodging = get({ ...p, activities: ["short-term-rental"] }, title);
  expect(lodging?.description).toContain(details);
  expect(lodging?.url?.join(" ")).toContain(source);
  expect(lodging?.nextDue).toBeUndefined();
});

it("routes Salem taxi activity, not limousine activity or generic retailers", () => {
  const title = "Check the Salem vehicle-for-hire license";
  const p = profile("Salem", "Marion");
  expect(get({ ...p, naics: "485310" }, title)?.description).toContain("approve renewal before");
  expect(get({ ...p, naics: "485320" }, title)).toBeUndefined();
  expect(get(p, title)).toBeUndefined();
});

it("keeps Gresham short stays out of the residential license pathway", () => {
  const p = profile("Gresham", "Multnomah");
  const str = "Register a Gresham short-term rental";
  const lease = "Get a Gresham residential rental license";
  const renter: BusinessProfile = { ...p, activities: ["short-term-rental"] };
  expect(get(renter, str)?.description).toContain("one-year registration");
  expect(get(renter, lease)).toBeUndefined();
  const landlord: BusinessProfile = { ...p, activities: ["long-term-residential-rental"] };
  expect(get(landlord, lease)?.description).toContain("in lieu");
  expect(get(landlord, str)).toBeUndefined();
  expect(get(landlord, "Hold a Gresham business license")?.cost?.amount).toBeUndefined();
});

it.each([
  ["Tigard", "Check Tigard food cart site approval", "approved pod stalls"],
  ["Beaverton", "Check Beaverton food cart and pod approvals", "temporary mobile sales"],
])("routes food carts to a separate city approval in %s", (city, title, detail) => {
  expect(get(profile(city, "Washington", { activities: ["food-truck"] }), title)?.description).toContain(
    detail,
  );
  expect(get(profile(city, "Washington", { naics: "722511" }), title)).toBeUndefined();
});

it("applies Gresham's public street or sidewalk permit only to vending", () => {
  const title = "Get a Gresham street or sidewalk vendor permit";
  expect(
    get(profile("Gresham", "Multnomah", { activities: ["sidewalk-vending"] }), title)?.description,
  ).toContain("parks");
  expect(get(profile("Gresham", "Multnomah", { activities: ["food-truck"] }), title)).toBeUndefined();
});

it("localizes the current deadline and the Gresham registration workflow", () => {
  const property = localize(evaluate(profile("Medford", "Jackson"), opts), es).items.find(
    (x) =>
      x.title.startsWith("Presentar la declaración de bienes muebles comerciales") &&
      x.title.includes("Jackson"),
  );
  expect(property?.description).toContain("siguiente día hábil");
  const results = localize(
    evaluate(profile("Gresham", "Multnomah", { activities: ["short-term-rental"] }), opts),
    es,
  );
  expect(
    results.items.find((x) => x.title === "Registre un alquiler de corta duración en Gresham")?.description,
  ).toContain("30 noches");
});
