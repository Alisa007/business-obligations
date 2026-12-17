import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "San Francisco",
    "San Francisco",
    "Check San Francisco’s food health permit before opening or taking over",
    "one month before the first day of operation",
  ],
  [
    "Hollister",
    "San Benito",
    "Get San Benito County’s food facility approval before stocking a new or remodeled site",
    "before stocking food or beverages",
  ],
  [
    "Mariposa",
    "Mariposa",
    "Check Mariposa County’s calendar-year food permit and remodel plans",
    "valid from January through December",
  ],
  [
    "Quincy",
    "Plumas",
    "Schedule Plumas County’s pre-opening inspection for an existing food facility",
    "schedule a pre-opening inspection",
  ],
  [
    "Crescent City",
    "Del Norte",
    "Use Del Norte County’s food plan check and the correct building office",
    "county Environmental Health still handles",
  ],
  [
    "Weaverville",
    "Trinity",
    "Use Trinity County’s new-owner food form and separate construction checklist",
    "new-owner application",
  ],
  [
    "Alturas",
    "Modoc",
    "Include the proposed menu with Modoc County’s retail food permit application",
    "Include a copy of the proposed menu",
  ],
  [
    "Susanville",
    "Lassen",
    "Obtain Lassen County’s food and building approvals before work begins",
    "both Environmental Health and applicable building approvals",
  ],
  [
    "Red Bluff",
    "Tehama",
    "Confirm Tehama County’s site requirements before filing fixed food plans",
    "confirm planning, water supply and sewage disposal",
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

  it("separates San Francisco wastewater authorization from the food health permit", () => {
    const p = profile("San Francisco", "San Francisco");
    const title = "Check San Francisco’s wastewater authorization for a food business takeover";
    const find = (input: BusinessProfile) => plan(input).find((i) => i.title === title);
    const item = find(p);
    expect(item).toMatchObject({
      ruleId: "local.seeded-city",
      jurisdiction: "city",
      obligationType: "other",
      kind: "prompt",
    });
    expect(item?.description).toContain("within 30 days of the official transfer");
    expect(item?.description).toContain("If food preparation generates fats, oils or grease");
    expect(item?.due).toBeUndefined();
    expect(countyItem(p, cases[0][2])?.authority).toContain("Public Health");
    expect(find({ ...p, naics: "722330" })).toBeUndefined();
    expect(find({ ...p, naics: "541511" })).toBeUndefined();
    expect(find({ ...p, homeBased: true, activities: ["cottage-food"] })).toBeUndefined();
    expect(find(profile("Oakland", "Alameda"))).toBeUndefined();
  });
});
