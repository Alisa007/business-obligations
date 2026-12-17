import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

// california-fixed-food-audit-48.test.ts
{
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
}

// california-fixed-food-audit-49.test.ts
{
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
}

// california-fixed-food-audit-50.test.ts
{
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
}

// california-fixed-food-audit-51.test.ts
{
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
}

// california-fixed-food-audit-52.test.ts
{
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
}

// california-fixed-food-audit-53.test.ts
{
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
}
