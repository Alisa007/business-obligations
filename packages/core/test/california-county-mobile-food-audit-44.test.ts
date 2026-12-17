import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Oakland",
    "Alameda",
    "Check Alameda County’s mobile food application and structural inspection",
    "structural inspection",
  ],
  [
    "Santa Ana",
    "Orange",
    "Check Orange County’s food truck permit and field inspection for renewal",
    "at a route or event stop",
  ],
  [
    "San Bernardino",
    "San Bernardino",
    "Choose San Bernardino County’s truck or compact cart review route",
    "restroom authorization",
  ],
  [
    "Sacramento",
    "Sacramento",
    "Check Sacramento County’s category D mobile food plans and inspection",
    "proof of prior permitting",
  ],
  [
    "Ventura",
    "Ventura",
    "Choose Ventura County’s mobile food permit type based on menu and operations",
    "four mobile food facility types",
  ],
  [
    "Salinas",
    "Monterey",
    "Prepare Monterey County’s mobile food renewal and inspection documents",
    "drawing of the changes",
  ],
  [
    "San Luis Obispo",
    "San Luis Obispo",
    "Check San Luis Obispo County’s mobile permit and commissary agreement",
    "both the mobile facility permit and the commissary permit",
  ],
  [
    "Santa Cruz",
    "Santa Cruz",
    "Check Santa Cruz County’s mobile food plan review and renewal inspection",
    "before issuing or renewing",
  ],
  [
    "Fairfield",
    "Solano",
    "Choose Solano County’s truck, ice cream or compact mobile food permit route",
    "trucks, trailers and towed carts",
  ],
  [
    "Woodland",
    "Yolo",
    "Check Yolo County’s reciprocity permit for Sacramento food trucks",
    "does not apply to compact carts",
  ],
] as const;
const asOf = "2026-12-10";
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  activities: ["food-truck"],
});
const plan = (p: BusinessProfile) => evaluate(p, { asOf }).items;
const local = (p: BusinessProfile, title: string) =>
  plan(p).find((item) => item.ruleId === "local.seeded-county" && item.title === title);

describe("Additional California county mobile food facilities", () => {
  it.each(cases)("uses the verified county mobile food route in %s", (city, county, title, detail) => {
    const p = profile(city, county);
    const item = local(p, title);
    expect(item).toMatchObject({
      jurisdiction: "county",
      obligationType: "food_permit",
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(item?.description).toContain(detail);
    expect(local({ ...p, activities: ["cmfo"] }, title)).toBeDefined();
    expect(local({ ...p, activities: [], naics: "722330" }, title)).toBeDefined();
    expect(local({ ...p, activities: [], naics: "722511", foodService: true }, title)).toBeUndefined();
    expect(local({ ...p, homeBased: true, activities: ["cottage-food"] }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });

  it("uses Berkeley’s health authority in place of Alameda County’s route", () => {
    const p = profile("Berkeley", "Alameda");
    expect(local(p, cases[0][2])).toBeUndefined();
    const title = "Check Berkeley’s city health approval for mobile food vending";
    expect(plan(p).find((item) => item.title === title)).toMatchObject({
      ruleId: "local.seeded-city",
      jurisdiction: "city",
      authority: "Berkeley Environmental Health Division",
      obligationType: "food_permit",
      kind: "prompt",
    });
    expect(plan(profile("Oakland", "Alameda")).some((item) => item.title === title)).toBe(false);
  });
});
