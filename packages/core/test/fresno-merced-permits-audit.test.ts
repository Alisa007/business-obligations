import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-19";
const profile = (city: string, patch: Partial<BusinessProfile> = {}): BusinessProfile => ({
  state: "CA",
  city,
  county: city === "Dos Palos" ? "Merced" : "Fresno",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  ...patch,
});
const plan = (p: BusinessProfile) => evaluate(p, { asOf: date });
const item = (p: BusinessProfile, title: string) => plan(p).items.find((entry) => entry.title === title);

it("makes the Coalinga fire inspection useful both before opening and annually without setting a calendar date", () => {
  const p = profile("Coalinga");
  const title = "Plan Coalinga’s business fire inspections";
  const en = plan(p);
  const fire = item(p, title);
  expect(fire?.description).toMatch(/before opening.*annual inspections.*\$109.*first year/);
  expect(fire?.url).toContain("https://www.coalinga.com/510/Business-License-Inspection-Program");
  expect(fire?.nextDue).toBeUndefined();
  expect(localize(en, es).items.find((x) => x.id === fire?.id)?.title).toContain("inspecciones");
});

it.each([
  ["Coalinga", "Check Coalinga’s quarterly lodging tax return and payment dates"],
  ["Selma", "Use Selma’s quarterly city hotel lodging tax return"],
])(
  "adds %s lodging penalties without inventing a due date or applying to unrelated activity",
  (city, title) => {
    const p = profile(city, { activities: ["hotel"] });
    const lodging = item(p, title);
    expect(lodging?.penalty).toMatchObject({ basis: "percent", rate: 10 });
    expect(lodging?.penalty?.note).toMatch(/another 10%.*30 days.*0.5%.*25%/);
    expect(item(profile(city), title)).toBeUndefined();
    const calendar = buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" });
    expect(calendar.events.some((e) => e.title === title)).toBe(false);
    expect(toICS(calendar.events)).not.toContain(title);
  },
);

it("keeps Dos Palos's ordinary renewal date distinct from the daily penalty threshold", () => {
  const p = profile("Dos Palos");
  const title = "Obtain a Dos Palos business license or tax certificate";
  expect(item(p, title)?.penalty?.note).toMatch(/15% daily.*more than 30 days/);
  const events = buildCalendar(p, { from: "2027-01-01", to: "2027-03-01" }).events;
  expect(events.filter((e) => e.title === title).map((e) => e.date)).toEqual(["2027-01-01"]);
});

it.each([
  ["Dos Palos", "Check the Dos Palos temporary banner permit", /Form B.*30 consecutive days.*90 days/],
  ["Reedley", "Check Reedley’s sign permit", /nonexempt.*building permit/],
  ["Selma", "Check Selma’s sign approval", /nonexempt.*building or electrical permit/],
] as const)("adds a separate %s sign path only when signage is planned", (city, title, detail) => {
  expect(item(profile(city), title)).toBeUndefined();
  expect(item(profile(city, { hasSignage: true }), title)?.description).toMatch(detail);
});

it("limits the Dos Palos encroachment route to public right-of-way projects", () => {
  const title = "Get Dos Palos’s encroachment permit";
  expect(item(profile("Dos Palos", { activities: ["tenant-improvement"] }), title)).toBeUndefined();
  expect(item(profile("Dos Palos", { activities: ["right-of-way-work"] }), title)?.description).toMatch(
    /licensed contractor.*right-of-way/,
  );
});

it("distinguishes Reedley park events from fixed food truck sites", () => {
  const park = "Check the Reedley public park event permit";
  const fixed = "Check Reedley’s requirements for a fixed food truck site";
  const organizer = profile("Reedley", { activities: ["event-organizer"] });
  const vendor = profile("Reedley", { activities: ["food-truck"] });
  expect(item(organizer, park)?.description).toContain("more than 25 people");
  expect(item(organizer, fixed)).toBeUndefined();
  expect(item(vendor, park)).toBeUndefined();
  expect(item(vendor, fixed)?.description).toMatch(/private property.*Fresno County health approval/);
});
