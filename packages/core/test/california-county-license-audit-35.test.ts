import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCounty } from "../src/data";

const required = [
  ["Colusa", "Colusa"],
  ["Eureka", "Humboldt"],
  ["Angels Camp", "Calaveras"],
  ["Madera", "Madera"],
  ["Merced", "Merced"],
  ["Mammoth Lakes", "Mono"],
] as const;
const notRequired = [
  ["Jackson", "Amador"],
  ["Mariposa", "Mariposa"],
  ["Portola", "Plumas"],
  ["Redding", "Shasta"],
] as const;
const p = (city: string, county: string, inUnincorporatedArea?: boolean): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  inUnincorporatedArea,
});
const items = (profile: BusinessProfile) => evaluate(profile, { asOf: "2026-12-10" }).items;
const countyLicense = (profile: BusinessProfile) =>
  items(profile).find(
    (it) => it.ruleId === "local.seeded-county" && it.obligationType === "business_license",
  );
const generic = (profile: BusinessProfile) =>
  items(profile).find((it) => it.ruleId === "local.business-license");

describe("California county license jurisdiction", () => {
  it.each(required)("uses the county license only at an unincorporated %s address", (city, county) => {
    const outside = p(city, county, true);
    expect(countyLicense(outside)).toMatchObject({
      jurisdiction: "county",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= "2026-12-10") },
    });
    expect(countyLicense(outside)?.kind).not.toBe("prompt");
    expect(generic(outside)).toBeUndefined();
    expect(countyLicense(p(city, county, false))).toBeUndefined();
  });

  it.each(notRequired)(
    "does not ask unincorporated %s addresses for a nonexistent general license",
    (city, county) => {
      expect(findCounty("CA", county)?.notRequired).toContain("business_license");
      const outside = p(city, county, true);
      expect(generic(outside)).toBeUndefined();
      expect(countyLicense(outside)).toBeUndefined();
      expect(
        items(outside).some((it) => it.jurisdiction === "county" && it.ruleId === "local.seeded-county"),
      ).toBe(true);
    },
  );

  it("does not let Shasta County's finding hide Redding's separate city license", () => {
    expect(
      items(p("Redding", "Shasta", false)).some(
        (item) =>
          item.jurisdiction === "city" &&
          (item.obligationType === "business_license" || item.ruleId === "local.business-license"),
      ),
    ).toBe(true);
  });

  it("does not apply a city no-license finding to an unincorporated county address", () => {
    expect(generic(p("Lafayette", "Contra Costa", false))).toBeUndefined();
    expect(generic(p("Lafayette", "Contra Costa", true))).toBeUndefined();
    expect(countyLicense(p("Lafayette", "Contra Costa", true))?.jurisdiction).toBe("county");
  });

  it("does not assume a no-license finding without an unincorporated location", () => {
    expect(generic(p("Mariposa", "Mariposa"))).toBeDefined();
  });

  it("leaves the county license unconfirmed when the boundary is unknown", () => {
    expect(countyLicense(p("June Lake", "Mono"))?.kind).toBe("prompt");
  });

  it("calendars Mono County renewal on August 5 only on the county route", () => {
    const outside = p("Mammoth Lakes", "Mono", true);
    const license = countyLicense(outside);
    const options = { from: "2027-01-01", to: "2028-12-31" };
    expect(
      buildCalendar(outside, options)
        .events.filter((it) => it.title === license?.title)
        .map((it) => it.date),
    ).toEqual(["2027-08-05", "2028-08-05"]);
    expect(
      buildCalendar(p("Mammoth Lakes", "Mono", false), options).events.some(
        (it) => it.title === license?.title,
      ),
    ).toBe(false);
  });

  it("does not invent a Merced County renewal day without a license issue date", () => {
    const profile = p("Merced", "Merced", true);
    const license = countyLicense(profile);
    expect(license?.deadline).toBeDefined();
    expect(
      buildCalendar(profile, { from: "2027-01-01", to: "2028-12-31" }).events.some(
        (it) => it.title === license?.title,
      ),
    ).toBe(false);
  });
});
