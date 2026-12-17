import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Chico",
    "Butte",
    "Choose the correct Butte County food facility application type",
    "give the anticipated closing date",
  ],
  [
    "Willows",
    "Glenn",
    "Use Glenn County’s signed food facility permit application for a takeover",
    "Complete and sign",
  ],
  [
    "Yreka",
    "Siskiyou",
    "Check Siskiyou County land use and food plans before starting work",
    "discuss the project with the land-use department first",
  ],
  [
    "Sonora",
    "Tuolumne",
    "Schedule Tuolumne County’s food facility inspection during construction",
    "75% inspection when flooring and plumbing are complete",
  ],
  [
    "Lakeport",
    "Lake",
    "Check Lake County’s zoning and pre-opening food facility inspections",
    "After the local building department completes its final inspection",
  ],
  [
    "Grass Valley",
    "Nevada",
    "Request Nevada County’s Business Advisory when buying a food business",
    "required Business Advisory",
  ],
  [
    "Redding",
    "Shasta",
    "Complete Shasta County’s full permit form when food facility ownership changes",
    "including the same ownership",
  ],
  [
    "Stockton",
    "San Joaquin",
    "Apply for San Joaquin County’s fixed food operating permit in your name",
    "Wait for approval",
  ],
  [
    "El Centro",
    "Imperial",
    "Check Imperial County’s food plan review before reopening after a closure",
    "90 days or more, except seasonally operating facilities",
  ],
  [
    "Bishop",
    "Inyo",
    "Use Inyo County’s retail food permit and new facility plan check",
    "two sets of detailed plans",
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
