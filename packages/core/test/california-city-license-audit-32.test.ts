import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCity } from "../src/data";

const fixtures = [
  ["Cudahy", "Los Angeles"],
  ["Ferndale", "Humboldt"],
  ["Grand Terrace", "San Bernardino"],
  ["Gridley", "Butte"],
  ["Holtville", "Imperial"],
  ["Ione", "Amador"],
  ["Lomita", "Los Angeles"],
  ["Rio Dell", "Humboldt"],
  ["Sand City", "Monterey"],
  ["Yreka", "Siskiyou"],
] as const;
const p = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  entityType: "llc",
  city,
  county,
});
const plan = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-11" }).items;

describe("Additional California city license requirements", () => {
  it.each(fixtures)("uses the verified city license instead of the generic prompt in %s", (city, county) => {
    expect(findCity("CA", city, county)?.status).toBe("rules");
    const items = plan(p(city, county));
    const lic = items.filter(
      (i) => i.ruleId === "local.seeded-city" && i.obligationType === "business_license",
    );
    expect(lic).toHaveLength(1);
    expect(lic[0]?.kind).not.toBe("prompt");
    expect(
      (lic[0]?.provenance.checkedOn ?? "") >=
        (["Gridley", "Yreka"].includes(city) ? "2026-12-11" : "2026-12-10"),
    ).toBe(true);
    expect(items.some((i) => i.ruleId === "local.business-license" && i.jurisdiction === "city")).toBe(false);
    expect(
      plan({ ...p(city, county), inUnincorporatedArea: true }).some(
        (i) => i.ruleId === "local.seeded-city" && i.obligationType === "business_license",
      ),
    ).toBe(false);
  });

  it("retains Cudahy zoning clearance and Yreka license applicability", () => {
    const c = plan(p("Cudahy", "Los Angeles")).find((i) => i.obligationType === "business_license");
    const y = plan(p("Yreka", "Siskiyou")).find((i) => i.obligationType === "business_license");
    expect(c?.description).toContain("must first obtain the city's zoning clearance");
    expect(y?.description).toContain("business is based elsewhere");
  });

  it("does not turn Grand Terrace's current renewal announcement into recurring calendar dates", () => {
    const city = p("Grand Terrace", "San Bernardino");
    const item = plan(city).find((i) => i.obligationType === "business_license");
    expect(item?.description).toContain("January 31, 2027");
    expect(
      buildCalendar(city, { from: "2027-01-01", to: "2029-12-31" }).events.some((event) =>
        event.title.includes("Grand Terrace business license"),
      ),
    ).toBe(false);
  });
});
