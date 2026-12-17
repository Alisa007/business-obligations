import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const fixtures = [
  ["Redding", "Shasta", "customer vehicle trips", true],
  ["Salinas", "Monterey", "coastal code and inland code", true],
  ["Placerville", "El Dorado", "approval by parcel size", true],
  ["San Diego", "San Diego", "one nonresident employee", true],
  ["Sacramento", "Sacramento", "part-time and specially regulated", true],
  ["Hayward", "Alameda", "in the Ashland and Cherryland Business District", true],
  ["San Bernardino", "San Bernardino", "renewable every 24 months", true],
  ["Woodland", "Yolo", "supplemental application", false],
  ["Santa Ana", "Orange", "simultaneous client or customer visits", true],
  ["Ventura", "Ventura", "clearance is a planning step", false],
] as const;
const profile = (city: string, county: string, outside?: boolean): BusinessProfile => ({
  state: "CA",
  entityType: "llc",
  homeBased: true,
  city,
  county,
  inUnincorporatedArea: outside,
});
const plan = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-10" }).items;
const occupation = (p: BusinessProfile) =>
  plan(p).find(
    (i) =>
      i.ruleId === "local.seeded-county" &&
      i.obligationType === "zoning" &&
      (i.provenance.checkedOn ?? "") >= "2026-12-10",
  );

describe("Additional California county home occupation pathways", () => {
  it.each(fixtures)(
    "applies the %s area county path only to a home-based profile",
    (city, county, clue, conditional) => {
      const p = profile(city, county, true);
      const item = occupation(p);
      expect(item?.description.toLowerCase()).toContain(clue.toLowerCase());
      expect(item?.jurisdiction).toBe("county");
      expect(item?.kind === "prompt").toBe(conditional);
      expect(plan(p).some((i) => i.ruleId === "local.home-occupation")).toBe(false);
      expect(occupation(profile(city, county, false))).toBeUndefined();
      expect(occupation({ ...p, homeBased: false })).toBeUndefined();
      expect(
        buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (e) => e.title === item?.title,
        ),
      ).toBe(false);
    },
  );

  it("keeps an uncertain address as a prompt rather than presuming county control", () => {
    const p = profile("Woodland", "Yolo");
    expect(occupation(p)?.kind).toBe("prompt");
    expect(occupation(p)?.provenance.confidence).toBe("unconfirmed");
    expect(plan(p).some((i) => i.ruleId === "local.home-occupation")).toBe(true);
  });

  it("keeps business licensing separate from zoning and preserves city license routes", () => {
    const unincorporated = profile("Woodland", "Yolo", true);
    const incorporated = profile("Placerville", "El Dorado", false);
    expect(
      plan(unincorporated).some(
        (i) => i.jurisdiction === "county" && i.obligationType === "business_license",
      ),
    ).toBe(true);
    expect(
      plan(incorporated).some((i) => i.jurisdiction === "city" && i.obligationType === "business_license"),
    ).toBe(true);
    expect(plan(incorporated).some((i) => i.ruleId === "local.home-occupation")).toBe(true);
  });
});
