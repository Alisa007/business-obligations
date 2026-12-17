import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCity } from "../src/data";

const cases = [
  ["Biggs", "Butte"],
  ["Fowler", "Fresno"],
  ["Huron", "Fresno"],
  ["Isleton", "Sacramento"],
  ["Lindsay", "Tulare"],
  ["Live Oak", "Sutter"],
  ["Mammoth Lakes", "Mono"],
  ["Mendota", "Fresno"],
  ["San Pablo", "Contra Costa"],
  ["San Juan Bautista", "San Benito"],
] as const;

const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  entityType: "llc",
  city,
  county,
});

const evaluateAt = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-11" }).items;
const cityLicenses = (p: BusinessProfile) =>
  evaluateAt(p).filter((item) => item.jurisdiction === "city" && item.obligationType === "business_license");

describe("Source-confirmed California municipal license routes", () => {
  it.each(cases)("replaces the generic %s prompt with one initial city license", (city, county) => {
    expect(findCity("CA", city, county)?.status).toBe("rules");
    const p = profile(city, county);
    const licenses = cityLicenses(p).filter((item) => item.kind !== "prompt");
    expect(licenses).toHaveLength(1);
    expect(licenses[0]).toMatchObject({
      ruleId: "local.seeded-city",
      provenance: {
        checkedOn: expect.toSatisfy(
          (on: string) =>
            on >=
            (["Fowler", "Live Oak", "Mammoth Lakes", "Mendota", "San Pablo"].includes(city)
              ? "2026-12-11"
              : "2026-12-10"),
        ),
      },
    });
    expect(licenses[0]?.kind).not.toBe("prompt");
    expect(cityLicenses({ ...p, inUnincorporatedArea: true })).toHaveLength(0);
  });

  it("separates physical-site approval in Fowler from the license itself", () => {
    expect(cityLicenses(profile("Fowler", "Fresno"))[0]?.description).toContain(
      "Planning and Building approvals",
    );
  });

  it("keeps the Isleton building record's original evidence date", () => {
    const row = findCity("CA", "Isleton", "Sacramento");
    expect(row?.items.find((item) => item.obligationType === "building_permit")?.checkedOn).toBe(
      "2026-12-04",
    );
  });

  it("distinguishes the San Juan Bautista renewal application from the later bill", () => {
    const p = profile("San Juan Bautista", "San Benito");
    const line = cityLicenses(p)[0];
    expect(line?.description).toContain("submit the renewal application by June 1");
    expect(line?.description).toContain("sends a separate bill");
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === line?.title),
    ).toBe(false);
  });
});
