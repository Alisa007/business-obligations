import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCity } from "../src/data";

const places = [
  ["Alturas", "Modoc"],
  ["Amador City", "Amador"],
  ["Del Rey Oaks", "Monterey"],
  ["Fort Jones", "Siskiyou"],
  ["Los Altos Hills", "Santa Clara"],
  ["Maricopa", "Kern"],
  ["Parlier", "Fresno"],
  ["Portola Valley", "San Mateo"],
  ["Windsor", "Sonoma"],
] as const;

const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  entityType: "llc",
  city,
  county,
});
const cityLicenses = (p: BusinessProfile) =>
  evaluate(p, { asOf: "2026-12-11" }).items.filter(
    (item) => item.jurisdiction === "city" && item.obligationType === "business_license",
  );

describe("California city licenses and renewals", () => {
  it.each(places)("uses the verified license route in %s, not a generic prompt", (city, county) => {
    const p = profile(city, county);
    const licenses = cityLicenses(p).filter((item) => item.category === "license");
    expect(licenses).toHaveLength(1);
    expect(licenses[0]).toMatchObject({
      ruleId: "local.seeded-city",
      provenance: {
        checkedOn: expect.toSatisfy(
          (on: string) => on >= (city === "Los Altos Hills" ? "2026-12-11" : "2026-12-10"),
        ),
      },
    });
    expect(licenses[0]?.kind).not.toBe("prompt");
    expect(cityLicenses({ ...p, inUnincorporatedArea: true })).toHaveLength(0);
  });

  it("distinguishes a Fort Jones application and no-license determination from the license tax", () => {
    const [item] = cityLicenses(profile("Fort Jones", "Siskiyou"));
    expect(item?.description).toContain("before engaging in business");
    expect(item?.description).toContain("does not need a license");
  });

  it("keeps the separate permit evidence dates for Los Altos Hills and Solvang", () => {
    for (const [city, county] of [
      ["Los Altos Hills", "Santa Clara"],
      ["Solvang", "Santa Barbara"],
    ] as const) {
      const row = findCity("CA", city, county);
      expect(row?.items.find((item) => item.obligationType === "building_permit")?.checkedOn).toBe(
        "2026-12-04",
      );
    }
  });

  it("reminds Solvang licensees before the calendar year ends, not on the issue anniversary", () => {
    const p = profile("Solvang", "Santa Barbara");
    const [item] = cityLicenses(p);
    expect(item?.description).toContain("payment date on the city renewal notice");
    const events = buildCalendar(p, { from: "2027-01-01", to: "2028-12-31" }).events.filter(
      (event) => event.title === item?.title,
    );
    expect(events.map((event) => event.date)).toEqual(["2027-12-31", "2028-12-31"]);
  });
});
