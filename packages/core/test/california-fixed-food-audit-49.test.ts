import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "San Jose",
    "Santa Clara",
    "Check Santa Clara County’s facility evaluation before taking over a food business",
    "even if it is presently closed",
  ],
  [
    "San Bernardino",
    "San Bernardino",
    "Use San Bernardino County’s change-of-ownership application for fixed food facilities",
    "applicable payment before you begin operating",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "Request Sonoma County’s menu and site review when buying a food business",
    "site review application does not authorize operation",
  ],
  [
    "San Rafael",
    "Marin",
    "Arrange Marin County’s food facility inspection before buying or opening",
    "even if the seller is still operating",
  ],
  [
    "Ukiah",
    "Mendocino",
    "Check Mendocino County’s proof of ownership for an operating food facility",
    "does not require that proof if the business is already closed",
  ],
  [
    "Marysville",
    "Yuba",
    "Submit Yuba County food facility plans when taking over an existing business",
    "not just for new construction or remodeling",
  ],
  [
    "Visalia",
    "Tulare",
    "Use Tulare County’s food permit intake for a new operator",
    "contact Environmental Health before submitting",
  ],
  [
    "Merced",
    "Merced",
    "Use Merced County’s food facility ownership change form",
    "select Change of Ownership rather than renewal",
  ],
  [
    "Fairfield",
    "Solano",
    "Use Solano County’s fixed retail food permit and ownership change route",
    "requires an annual health permit",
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

  it("requires a new mobile application and plan review on takeover without removing the distinct prior-permit route", () => {
    const p = { ...profile("Redwood City", "San Mateo"), naics: "722330" };
    const item = countyItem(p, "Check San Mateo County mobile food permit and prior-plan exception");
    expect(item?.description).toContain(
      "new application and plan review process even if the seller’s permit is current",
    );
    expect(item?.description).toContain("Outside a takeover");
    expect(item?.description).toContain("does not authorize vending in San Mateo County");
    expect(countyItem({ ...p, naics: "722511" }, item?.title ?? "")).toBeUndefined();
  });
});
