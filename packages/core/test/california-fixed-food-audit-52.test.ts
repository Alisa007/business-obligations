import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Placerville",
    "El Dorado",
    "Submit El Dorado County’s ownership change request before a food takeover",
    "not permission to operate without a health permit",
  ],
  [
    "Colusa",
    "Colusa",
    "Distinguish Colusa County’s optional walkthrough from food plan approval",
    "walkthrough is not approval",
  ],
  [
    "Jackson",
    "Amador",
    "Use Amador County’s permit for a takeover and check if plans are needed",
    "no change in operations, equipment or building",
  ],
  [
    "Madera",
    "Madera",
    "Use Madera County’s operating permit and separate fixed food plan review",
    "separate Food Facility Plan Review Application",
  ],
  [
    "San Andreas",
    "Calaveras",
    "Check Calaveras County’s food plan review and ownership-change service",
    "separately listed change-of-ownership service",
  ],
  [
    "Yuba City",
    "Sutter",
    "Check Sutter County food plan review before changes to a restaurant or market",
    "preparation methods, equipment or storage capacity",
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

  const laTitle = "Get and renew the Los Angeles County food establishment health permit";
  const cityItem = (p: BusinessProfile) =>
    plan(p).find((i) => i.ruleId === "industry.california-local-food-office");

  it("uses fiscal-year renewal rather than the permit anniversary for covered fixed food", () => {
    const p = profile("Los Angeles", "Los Angeles");
    const i = countyItem(p, laTitle);
    expect(i?.description).toContain("request a site evaluation");
    expect(i?.frequency).toBe("ongoing");
    expect(i?.description).toContain("July–June fiscal year, not the license anniversary");
    expect(i?.due).toBeUndefined();
    expect(countyItem({ ...p, naics: "722330" }, laTitle)).toBeUndefined();
    expect(countyItem({ ...p, homeBased: true, foodService: true }, laTitle)).toBeUndefined();
    expect(cityItem(p)).toBeUndefined();
  });

  it.each([
    [
      "Long Beach",
      "inactive or closed premises",
      "https://www.longbeach.gov/health/inspections-and-reporting/inspections/environmental-health-bureau/plan-check/",
    ],
    ["Pasadena", "has stayed open", "https://www.cityofpasadena.net/public-health/environmental-health/"],
    [
      "Vernon",
      "consolidated fiscal-year",
      "https://www.cityofvernonca.gov/government/health-and-environmental-control/food-safety-defense-and-consumer-protection",
    ],
  ] as const)("selects only the covered fixed food issuer in %s", (city, detail, url) => {
    const p = profile(city, "Los Angeles");
    expect(countyItem(p, laTitle)).toBeUndefined();
    expect(cityItem(p)).toMatchObject({ jurisdiction: "city", obligationType: "food_permit" });
    expect(cityItem(p)?.description).toContain(detail);
    expect(cityItem(p)?.url).toContain(url);
    expect(cityItem({ ...p, naics: "722330" })).toBeUndefined();
    expect(cityItem({ ...p, homeBased: true, foodService: true })).toBeUndefined();
    expect(cityItem({ ...p, naics: "722330", activities: ["fixed_food_facility"] })).toBeDefined();
  });
});
