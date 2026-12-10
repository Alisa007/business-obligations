import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCounty } from "../src/data";

const asOf = "2026-12-10";
const fixtures = [
  ["Mansfield", "De Soto", "desoto", "DeSoto Parish Sales and Use Tax Commission"],
  ["Colfax", "Grant", "grant", "Grant Parish Sales and Use Tax Department"],
  ["New Iberia", "Iberia", "iberia", "Iberia Parish Sales and Use Tax Department"],
  ["Plaquemine", "Iberville", "iberville", "Iberville Parish Sales Tax Department"],
  ["Jennings", "Jefferson Davis", "jefferson-davis", "Jefferson Davis Parish School Board"],
  ["Ruston", "Lincoln", "lincoln", "Lincoln Parish Sales and Use Tax Commission"],
  ["Natchitoches", "Natchitoches", "natchitoches", "Natchitoches Tax Commission"],
  ["Lutcher", "St. James", "st-james", "St. James Parish School Board Sales and Use Tax Department"],
  ["Breaux Bridge", "St. Martin", "st-martin", "St. Martin Parish School District Sales Tax Department"],
  ["Abbeville", "Vermilion", "vermilion", "Vermilion Parish School Board Sales Tax Division"],
] as const;

const profile = (
  city: string,
  county: string,
  overrides: Partial<BusinessProfile> = {},
): BusinessProfile => ({
  entityType: "llc",
  state: "LA",
  city,
  county,
  ...overrides,
});
const lodging = (p: BusinessProfile) =>
  evaluate(p, { asOf }).items.filter(
    (item) => item.ruleId === "local.seeded-county" && item.obligationType === "lodging_tax",
  );

describe("Ten additional Louisiana occupancy returns", () => {
  it.each(fixtures)("uses the local collector for lodging in %s, %s", (city, county, key, authority) => {
    expect(
      findCounty("LA", county)?.items.some((item) => item.id === key + "-la.hotel-occupancy-report"),
    ).toBe(true);
    expect(lodging(profile(city, county, { naics: "721110" }))).toEqual([
      expect.objectContaining({ authority, jurisdiction: "county" }),
    ]);
    expect(lodging(profile(city, county, { industry: "retail", sellsTaxableGoods: true }))).toHaveLength(0);
  });

  it("preserves time and location qualifiers without creating guessed calendar dates", () => {
    const p = profile("Mansfield", "De Soto", { activities: ["overnight_camping"] });
    const item = lodging(p)[0];
    expect(item?.deadline).toMatch(/1st.*21st/);
    expect(item?.kind).toBe("prompt");
    expect(item?.description).toContain("including Mansfield");
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((event) =>
        event.title.includes("De Soto hotel and motel occupancy"),
      ),
    ).toBe(false);
  });

  it("does not assign hotel-only forms to home rentals or overnight camping", () => {
    expect(lodging(profile("Abbeville", "Vermilion", { activities: ["short_term_rental"] }))).toHaveLength(0);
    expect(lodging(profile("Abbeville", "Vermilion", { naics: "721211" }))).toHaveLength(0);
    expect(lodging(profile("Colfax", "Grant", { naics: "721211" }))).toHaveLength(1);
  });

  it("retains St. James combined reporting and prompts about Henderson's separate route", () => {
    const stJames = lodging(profile("Lutcher", "St. James Parish", { activities: ["motel"] }))[0];
    expect(stJames?.description).toContain("Column H");
    const stMartin = lodging(profile("Henderson", "St. Martin Parish", { activities: ["hotel"] }))[0];
    expect(stMartin?.kind).toBe("prompt");
    expect(stMartin?.description).toContain("Town of Henderson");
  });
});
