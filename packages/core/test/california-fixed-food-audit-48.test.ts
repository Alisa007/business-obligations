import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Oakland",
    "Alameda",
    "Check Alameda County’s fixed food permit when taking over a business",
    "closed or vacant site",
  ],
  [
    "Santa Ana",
    "Orange",
    "Check Orange County’s fixed food permit and conditional takeover process",
    "within seven business days",
  ],
  [
    "San Diego",
    "San Diego",
    "Check San Diego County food permit and plans before reopening or remodeling",
    "has been closed or is being remodeled",
  ],
  [
    "Fresno",
    "Fresno",
    "Obtain Fresno County’s food permit before operating under new ownership",
    "before opening under new ownership",
  ],
  [
    "Redwood City",
    "San Mateo",
    "Check San Mateo County’s fixed food plan review and separate annual permit",
    "the county invoices the first annual health permit separately",
  ],
  [
    "Martinez",
    "Contra Costa",
    "Check Contra Costa’s evaluation and permit for a food business takeover",
    "evaluates the facility before approving",
  ],
  [
    "Sacramento",
    "Sacramento",
    "Check Sacramento County’s fixed food permit before ownership changes",
    "before assuming ownership",
  ],
  [
    "Riverside",
    "Riverside",
    "Check Riverside County fixed food permits and plan approval before work",
    "needed structural upgrades",
  ],
  [
    "Santa Cruz",
    "Santa Cruz",
    "Choose Santa Cruz County’s fixed facility evaluation or plan review",
    "permit lapsed more than six months",
  ],
  [
    "Ventura",
    "Ventura",
    "Check Ventura County’s fixed food review when changing premises or operations",
    "with equipment added, changed or moved",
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

  it("routes Berkeley's restaurant to the city instead of the county", () => {
    const p = profile("Berkeley", "Alameda");
    expect(countyItem(p, cases[0][2])).toBeUndefined();
    expect(
      plan(p).find((i) => i.title === "Use Berkeley’s city permit for a fixed food facility"),
    ).toMatchObject({
      jurisdiction: "city",
      ruleId: "local.seeded-city",
      authority: "Berkeley Environmental Health Division",
    });
  });

  it("retains independent fixed and mobile processes when both operations are explicit", () => {
    const p = { ...profile("San Diego", "San Diego"), activities: ["food-truck", "fixed_food_facility"] };
    expect(countyItem(p, cases[2][2])).toBeDefined();
    expect(
      plan(p).some(
        (i) =>
          i.jurisdiction === "county" &&
          i.title === "Check San Diego County mobile food plan review or consultation",
      ),
    ).toBe(true);
  });
});
