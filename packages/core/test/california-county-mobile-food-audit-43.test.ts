import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Los Angeles",
    "Los Angeles",
    "Check Los Angeles County food truck or sidewalk cart health approval",
    "limited food-only exception",
  ],
  [
    "San Diego",
    "San Diego",
    "Check San Diego County mobile food plan review or consultation",
    "qualify for a consultation",
  ],
  [
    "Redwood City",
    "San Mateo",
    "Check San Mateo County mobile food permit and prior-plan exception",
    "expired less than one year ago",
  ],
  [
    "Martinez",
    "Contra Costa",
    "Check Contra Costa County mobile food permit, commissary and site rules",
    "one-hour daily limit per site",
  ],
  [
    "Riverside",
    "Riverside",
    "Choose Riverside County’s mobile food permit category",
    "what is prepared on the unit",
  ],
  [
    "Fresno",
    "Fresno",
    "Use Fresno County’s mobile food vehicle permit and inspection process",
    "commissary authorization signed",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "Use Sonoma County’s mobile food facility packet and commissary approval",
    "does not allow a permitted home-meal operation",
  ],
  [
    "Napa",
    "Napa",
    "Check Napa County’s mobile food facility agreement and approval",
    "required restroom documentation",
  ],
  [
    "Auburn",
    "Placer",
    "Check Placer County’s mobile food health permit and annual inspection",
    "annual commissary letter",
  ],
  [
    "Bakersfield",
    "Kern",
    "Check Kern County mobile food plan approval before applying for a permit",
    "wait for plan approval",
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

describe("California county mobile food facilities", () => {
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

  it.each(["Long Beach", "Pasadena", "Vernon"])("does not assign LA County’s application to %s", (city) => {
    expect(local(profile(city, "Los Angeles"), cases[0][2])).toBeUndefined();
  });
});
