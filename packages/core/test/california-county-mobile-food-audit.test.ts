import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

// california-county-mobile-food-audit-43.test.ts
{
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
}

// california-county-mobile-food-audit-44.test.ts
{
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
}

// california-county-mobile-food-audit-45.test.ts
{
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
}
