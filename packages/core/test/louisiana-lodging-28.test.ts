import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCounty } from "../src/data";

const asOf = "2026-12-10";
const fixtures = [
  ["Monroe", "Ouachita", "ouachita", "City of Monroe Taxation & Revenue Division"],
  ["Houma", "Terrebonne", "terrebonne", "Terrebonne Parish Sales and Use Tax Department"],
  ["Lake Charles", "Calcasieu", "calcasieu", "Calcasieu Parish School Board Sales and Use Tax Department"],
  ["Thibodaux", "Lafourche", "lafourche", "Lafourche Parish School Board Sales and Use Tax Department"],
  ["Covington", "St. Tammany", "st-tammany", "St. Tammany Parish Sheriff's Office Sales Tax Division"],
  ["Alexandria", "Rapides", "rapides", "Rapides Parish Police Jury Sales and Use Tax Department"],
  ["Opelousas", "St. Landry", "st-landry", "St. Landry Parish local tax collector and Tourist Commission"],
  ["Hahnville", "St. Charles", "st-charles", "St. Charles Parish Sales Tax Department"],
  ["Lafayette", "Lafayette", "lafayette", "Lafayette Parish School System Sales Tax Division"],
  ["Bossier City", "Bossier", "bossier", "Bossier City-Parish Sales and Use Tax Division"],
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

describe("Louisiana property-parish occupancy reporting", () => {
  it.each(fixtures)("uses the local collector for lodging in %s, %s", (city, county, key, authority) => {
    expect(
      findCounty("LA", county)?.items.some((item) => item.id === key + "-la.hotel-occupancy-report"),
    ).toBe(true);
    expect(lodging(profile(city, county, { naics: "721110" }))).toEqual([
      expect.objectContaining({ authority, jurisdiction: "county" }),
    ]);
    expect(lodging(profile(city, county, { industry: "retail", sellsTaxableGoods: true }))).toHaveLength(0);
  });

  it("keeps the nominal due date separate from delinquency and does not invent calendar events", () => {
    const p = profile("Monroe", "Ouachita Parish", { activities: ["hotel"] });
    expect(lodging(p)[0]?.deadline).toMatch(/1st.*21st/);
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((event) =>
        event.title.includes("Ouachita hotel and motel occupancy"),
      ),
    ).toBe(false);
  });

  it("does not impose Lafayette's hotel-only form on a short-term home rental", () => {
    expect(lodging(profile("Lafayette", "Lafayette", { activities: ["short_term_rental"] }))).toHaveLength(0);
  });

  it("includes covered campground reports when supported and prompts for district applicability", () => {
    expect(lodging(profile("Bossier City", "Bossier", { naics: "721211" }))).toHaveLength(1);
    expect(lodging(profile("Thibodaux", "Lafourche", { activities: ["rv_park"] }))).toHaveLength(1);
    const ward = lodging(profile("Covington", "St. Tammany", { activities: ["hotel"] }))[0];
    expect(ward).toMatchObject({ kind: "prompt", verificationLevel: "page_only" });
    expect(ward?.description).toContain("Do not apply the ward-specific charge parish-wide");
  });
});
