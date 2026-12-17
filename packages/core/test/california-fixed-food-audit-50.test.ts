import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Bakersfield",
    "Kern",
    "Check Kern County’s food permit and inspection when taking over",
    "renewal invoices sent in July",
  ],
  [
    "Eureka",
    "Humboldt",
    "Check Humboldt County’s food facility plans before the building permit",
    "before the local building official issues",
  ],
  [
    "Roseville",
    "Placer",
    "Check Placer County’s food facility takeover and payment process",
    "before the first day of operation",
  ],
  [
    "Salinas",
    "Monterey",
    "Use Monterey County’s new food facility or change-of-permit application",
    "not treat an ownership change as a renewal",
  ],
  [
    "Napa",
    "Napa",
    "Check Napa County food plans and applicable well or septic approvals",
    "If the site relies",
  ],
  [
    "Davis",
    "Yolo",
    "Use Yolo County’s food service permit for the new owner and location",
    "cannot transfer to a new owner or location",
  ],
  [
    "San Luis Obispo",
    "San Luis Obispo",
    "Get a San Luis Obispo County food permit before operating a purchased or leased site",
    "currently or formerly permitted",
  ],
  [
    "Santa Barbara",
    "Santa Barbara",
    "Distinguish Santa Barbara County food takeovers from construction plan check",
    "no equipment modification or construction",
  ],
  [
    "Modesto",
    "Stanislaus",
    "Follow Stanislaus County’s food plan approval and inspection instructions",
    "as directed in the county’s approval letter",
  ],
  [
    "Hanford",
    "Kings",
    "Check Kings County food plans and final inspection before opening",
    "arrange the final health inspection",
  ],
] as const;
const asOf = "2026-12-10";
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  naics: "722511",
});
const plan = (p: BusinessProfile) => evaluate(p, { asOf }).items;
const countyItem = (p: BusinessProfile, title: string) =>
  plan(p).find((i) => i.ruleId === "local.seeded-county" && i.title === title);

describe("Verified California fixed food facility routes", () => {
  it.each(cases)("shows the fixed food pathway in %s", (city, county, title, detail) => {
    const p = profile(city, county);
    const item = countyItem(p, title);
    expect(item).toMatchObject({
      jurisdiction: "county",
      obligationType: "food_permit",
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(item?.description).toContain(detail);
    expect(countyItem({ ...p, naics: "445110" }, title)).toBeDefined();
    expect(countyItem({ ...p, naics: undefined, foodService: true }, title)).toBeDefined();
    expect(countyItem({ ...p, naics: "541511" }, title)).toBeUndefined();
    expect(countyItem({ ...p, naics: "722330" }, title)).toBeUndefined();
    expect(countyItem({ ...p, activities: ["food-truck"], foodService: true }, title)).toBeUndefined();
    expect(countyItem({ ...p, activities: ["cottage-food"], homeBased: true }, title)).toBeUndefined();
    expect(countyItem({ ...p, homeBased: true, foodService: true }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
});
