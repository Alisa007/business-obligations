import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const make = (city: string, county = "Fresno", extra: Partial<BusinessProfile> = {}): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  ...extra,
});
const check = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-19" });
const get = (p: BusinessProfile, title: string) => check(p).items.find((x) => x.title === title);
it("keeps Coalinga's first-year filing separate from its late threshold and renewal date", () => {
  const p = make("Coalinga");
  const title = "Obtain a Coalinga business license or tax certificate";
  const license = get(p, title);
  expect(license?.description).toMatch(
    /amended first-year return.*following March 1.*credit the registration fee/,
  );
  expect(license?.penalty).toMatchObject({ basis: "percent", rate: 25 });
  expect(license?.penalty?.note).toMatch(/15 days.*1.5% interest/);
  const events = buildCalendar(p, { from: "2027-01-01", to: "2027-03-03" }).events.filter(
    (x) => x.title === title,
  );
  expect(events.map((x) => x.date)).toEqual(["2027-03-01"]);
  expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270301");
});
it("scope-checks Coalinga's signs and both cities' public-way permits", () => {
  const p = make("Coalinga");
  const sign = "Get Coalinga’s sign permit";
  expect(get(p, sign)).toBeUndefined();
  expect(get({ ...p, hasSignage: true }, sign)?.description).toContain("temporary or permanent");
  for (const name of ["Coalinga", "Reedley"]) {
    const title = `Get ${name}’s encroachment permit`;
    expect(get(make(name, "Fresno", { activities: ["tenant-improvement"] }), title)).toBeUndefined();
    expect(
      get(make(name, "Fresno", { activities: ["right-of-way-work"] }), title)?.url?.length,
    ).toBeGreaterThan(0);
  }
});
it("places the Dos Palos contractor license at or before building permit submission, and scopes event organizers", () => {
  const p = make("Dos Palos", "Merced");
  const title = "Check the Dos Palos temporary event permit";
  expect(get(p, "Obtain a Dos Palos business license or tax certificate")?.description).toContain(
    "before or with the building permit application",
  );
  expect(get({ ...p, activities: ["temporary-food-vendor"] }, title)).toBeUndefined();
  expect(get({ ...p, activities: ["event-organizer"] }, title)?.description).toContain("events supplement");
});
it("distinguishes Reedley's annual license and hotel penalties without inventing fixed hotel dates", () => {
  const p = make("Reedley", "Fresno", { activities: ["hotel"] });
  const business = get(p, "Obtain a Reedley business license or tax certificate");
  expect(business?.penalty?.note).toMatch(/20% per month.*30 days.*Daily licenses: 10%/);
  const hotel = check(p).items.find((x) => x.penalty?.note?.includes("another 10% if unpaid after 30 days"));
  expect(hotel?.penalty).toMatchObject({ basis: "percent", rate: 10 });
  expect(hotel?.nextDue).toBeUndefined();
});
it("models Selma's minimum late penalty without inventing a universal due date", () => {
  const p = make("Selma");
  const en = check(p);
  const license = en.items.find((x) => x.title === "Obtain a Selma business license or tax certificate");
  expect(license?.penalty?.note).toMatch(/45 days.*50%.*\$25 minimum/);
  expect(license?.nextDue).toBeUndefined();
  expect(localize(en, es).items.find((x) => x.id === license?.id)?.penalty?.note).toContain("mínimo $25");
});
