import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-19";
const base = { state: "CA", entityType: "llc", isFormed: true, inUnincorporatedArea: false } as const;
const home = { homeBased: true };
const vending = { activities: ["sidewalk-vending"] } satisfies Partial<BusinessProfile>;
const cases = [
  [
    "Santa Rosa",
    "Sonoma",
    home,
    /right Santa Rosa permit/,
    { basis: "varies", note: /386\.37.*surcharges/ },
    "16129",
  ],
  ["Larkspur", "Marin", home, /Larkspur’s Home Occupation/, { min: 49, max: 98 }, "22821"],
  ["Dixon", "Solano", home, /Dixon’s home occupation/, { amount: 201 }, "26-090"],
  ["Lincoln", "Placer", home, /Lincoln’s Home Occupation/, { amount: 125 }, "business-license-fees-812026"],
  [
    "Lincoln",
    "Placer",
    vending,
    /Lincoln sidewalk vending/,
    { amount: 180, note: /renewal fee is \$90/ },
    "master-fee-schedule-effective-812026",
  ],
  [
    "Ripon",
    "San Joaquin",
    home,
    /Ripon’s Home Occupation/,
    { amount: 199, note: /2027/ },
    "Apply-for-a-Business-License",
  ],
  [
    "Roseville",
    "Placer",
    home,
    /Roseville’s Home Occupation/,
    { amount: 53, note: /3% technology/ },
    "Entitlement%20Fee%20Schedule",
  ],
] satisfies [string, string, Partial<BusinessProfile>, RegExp, object, string][];

it.each(cases)(
  "uses the adopted %s permit fee and source in %s County",
  (city, county, attrs, title, cost, source) => {
    const profile: BusinessProfile = { ...base, city, county, ...attrs };
    const plan = evaluate(profile, { asOf });
    const item = plan.items.find((i) => title.test(i.title));
    expect(item?.cost).toMatchObject(cost);
    expect(item?.url).toContainEqual(expect.stringContaining(source));
    if (item?.cost?.note) {
      expect(localize(plan, es).items.find((i) => i.id === item.id)?.cost?.note).not.toEqual(item.cost.note);
    }
    if (profile.homeBased) {
      expect(
        evaluate({ ...profile, homeBased: false }, { asOf }).items.some((i) => title.test(i.title)),
      ).toBe(false);
      expect(
        evaluate({ ...profile, inUnincorporatedArea: true }, { asOf }).items.some((i) => title.test(i.title)),
      ).toBe(false);
    }
    expect(
      buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((i) => title.test(i.title)),
    ).toBe(false);
  },
);

it("keeps Dixon’s processing estimate separate from renewal timing", () => {
  const plan = evaluate({ ...base, city: "Dixon", county: "Solano" }, { asOf });
  const item = plan.items.find((i) => i.title.startsWith("Obtain and renew a Dixon business license"));
  expect(item?.processingTime).toMatch(/30 days for a new application/);
  expect(item?.description).toMatch(/expire December 31/);
  expect(localize(plan, es).items.find((i) => i.id === item?.id)?.processingTime).toMatch(/30 días/);
});

it("shows Lincoln’s updated ordinary license fee without treating it as the home permit fee", () => {
  const plan = evaluate({ ...base, city: "Lincoln", county: "Placer" }, { asOf });
  const item = plan.items.find((i) => i.title.startsWith("Obtain and renew a Lincoln business license"));
  expect(item?.cost?.note).toMatch(/\$30 plus the \$4/);
  expect(item?.url).toContainEqual(expect.stringContaining("business-license-fees-812026"));
});

it("routes Siskiyou stationary equipment to the district even at an incorporated address", () => {
  const profile: BusinessProfile = {
    ...base,
    city: "Yreka",
    county: "Siskiyou",
    activities: ["commercial-generator"],
  };
  const plan = evaluate(profile, { asOf });
  const item = plan.items.find((i) => i.title.includes("Siskiyou’s stationary-source air permits"));
  expect(item?.description).toMatch(/Authority to Construct.*Permit to Operate.*50 horsepower/);
  expect(item?.url).toContainEqual("https://www.siskiyoucounty.gov/917/Stationary-Source-Permits");
  expect(localize(plan, es).items.find((i) => i.id === item?.id)?.description).toMatch(/50 caballos/);
  expect(
    evaluate({ ...profile, activities: ["event-organizer"], naics: "5411" }, { asOf }).items.some((i) =>
      i.title.includes("Siskiyou’s stationary-source air permits"),
    ),
  ).toBe(false);
  expect(
    buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((i) =>
      i.title.includes("Siskiyou’s stationary-source air permits"),
    ),
  ).toBe(false);
});
