import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-19";
const base = { state: "CA", entityType: "llc", isFormed: true, inUnincorporatedArea: false } as const;
const home = { homeBased: true };
const event = { activities: ["event-organizer"] } satisfies Partial<BusinessProfile>;
const fees = [
  [
    "Sacramento",
    "Sacramento",
    home,
    /File Sacramento’s Home Occupation Permit/,
    { basis: "flat", amount: 333 },
    "CDD-0028",
  ],
  [
    "Temecula",
    "Riverside",
    home,
    /Submit Temecula’s Home Occupation Form/,
    { basis: "flat", amount: 20 },
    "FY2026-27-User-Fee-Schedule",
  ],
  [
    "Temecula",
    "Riverside",
    event,
    /Submit Temecula’s temporary-use permit/,
    { basis: "varies", min: 78, max: 316 },
    "FY2026-27-User-Fee-Schedule",
  ],
  [
    "Oroville",
    "Butte",
    home,
    /Submit Oroville’s home occupation/,
    { basis: "varies", min: 136, max: 272 },
    "Adopted-Fee-Schedule-for-Use-in-FY-2026-27",
  ],
  [
    "Oroville",
    "Butte",
    {},
    /Check the Oroville fire prevention rules/,
    { basis: "flat", amount: 100 },
    "Adopted-Fee-Schedule-for-Use-in-FY-2026-27",
  ],
  [
    "Gardena",
    "Los Angeles",
    home,
    /Check the Gardena home occupation permit/,
    { basis: "flat", amount: 134 },
    "City-Fee-Schedule-Effective-July-1-2026",
  ],
  [
    "Sacramento",
    "Sacramento",
    event,
    /Apply separately for a Sacramento public-space event/,
    { basis: "varies", min: 55 },
    "Special%20Event%20Permit%20Application",
  ],
  [
    "Burbank",
    "Los Angeles",
    {},
    /Obtain a Burbank certificate of occupancy/,
    { basis: "varies", min: 469.37, max: 533.08 },
    "11-5-26",
  ],
] satisfies [string, string, Partial<BusinessProfile>, RegExp, object, string][];
it.each(fees)("uses the official fee in %s for %s County", (city, county, attrs, title, cost, source) => {
  const input: BusinessProfile = { ...base, city, county, ...attrs };
  const plan = evaluate(input, { asOf });
  const item = plan.items.find((i) => title.test(i.title));
  expect(item?.cost).toMatchObject(cost);
  expect(item?.url).toContainEqual(expect.stringContaining(source));
  if (item?.cost?.note) {
    expect(localize(plan, es).items.find((i) => i.id === item.id)?.cost?.note).not.toEqual(item.cost.note);
  }
  if (input.homeBased) {
    expect(evaluate({ ...input, homeBased: false }, { asOf }).items.some((i) => title.test(i.title))).toBe(
      false,
    );
    expect(
      evaluate({ ...input, inUnincorporatedArea: true }, { asOf }).items.some((i) => title.test(i.title)),
    ).toBe(false);
  }
  expect(buildCalendar(input, { from: asOf, to: "2027-12-31" }).events.some((i) => title.test(i.title))).toBe(
    false,
  );
});
it("shows Redding’s monthly delinquency rate and cap", () => {
  const item = evaluate({ ...base, city: "Redding", county: "Shasta" }, { asOf }).items.find((i) =>
    i.title.startsWith("Obtain and renew the Redding business license"),
  );
  expect(item?.penalty).toMatchObject({ basis: "percent", rate: 10 });
  expect(item?.penalty?.note).toContain("capped at 50%");
  expect(item?.url).toContainEqual(expect.stringContaining("business_licenses/faq.php"));
});
it("retains business-day units for Fresno Planning’s estimate", () => {
  const input = { ...base, city: "Fresno", county: "Fresno", ...home };
  const plan = evaluate(input, { asOf });
  const item = plan.items.find((i) => i.title.includes("Home Occupation Zone Clearance from Fresno"));
  expect(item?.processingTime).toBe("Up to 14 business days from acceptance.");
  expect(localize(plan, es).items.find((i) => i.id === item?.id)?.processingTime).toContain(
    "14 días hábiles",
  );
  expect(item?.url).toContainEqual(expect.stringContaining("applications-forms-fees"));
});
