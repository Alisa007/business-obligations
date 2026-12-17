import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Chico",
    "Butte",
    "Check Butte County’s mobile food plan review and event-only option",
    "exclusively at community events",
  ],
  [
    "Eureka",
    "Humboldt",
    "Check Humboldt County’s mobile food permit when buying a used unit",
    "apply in your own name",
  ],
  [
    "El Centro",
    "Imperial",
    "Use Imperial County’s current mobile food forms and preopening inspection",
    "Most applicants schedule a compliance inspection",
  ],
  [
    "Ukiah",
    "Mendocino",
    "Use Mendocino County’s mobile packet and approved commissary agreement",
    "owner or manager complete",
  ],
  [
    "Merced",
    "Merced",
    "Use Merced County’s separate mobile and compact food application guidance",
    "storage endorsement",
  ],
  [
    "Stockton",
    "San Joaquin",
    "Choose San Joaquin County’s new, previously permitted or limited kitchen route",
    "previously held a California permit",
  ],
  [
    "Santa Barbara",
    "Santa Barbara",
    "Prepare Santa Barbara County’s mobile food inspection documents before renewal",
    "any changed menu",
  ],
  [
    "San Jose",
    "Santa Clara",
    "Check Santa Clara County’s mobile food packet and prior permit documents",
    "license plate or VIN",
  ],
  [
    "Visalia",
    "Tulare",
    "Use Tulare County’s mobile food plan check and supporting forms",
    "separate campus vendor program",
  ],
  [
    "Marysville",
    "Yuba",
    "Check Yuba County’s mobile food vehicle decal and pushcart route",
    "pass inspection annually",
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

describe("California county mobile food plans and inspections", () => {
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
});
