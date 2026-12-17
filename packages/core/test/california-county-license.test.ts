import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCounty } from "../src/data";
import { describe, expect, it } from "vitest";

// california-county-license-audit-35.test.ts
{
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
}

// california-county-license-audit-46.test.ts
{
  const cases = [
    [
      "Newark",
      "Alameda",
      "Obtain the Alameda County business license",
      "required",
      "ordinary renewal is January 1",
    ],
    [
      "Lafayette",
      "Contra Costa",
      "Obtain the Contra Costa County business license",
      "required",
      "tax is annual",
    ],
    [
      "Placerville",
      "El Dorado",
      "Obtain and renew the El Dorado County business license",
      "required",
      "account number and PIN",
    ],
    [
      "Fresno",
      "Fresno",
      "Check whether Fresno County licenses your unincorporated business",
      "prompt",
      "Tax Rate Area",
    ],
    [
      "Salinas",
      "Monterey",
      "Check Monterey County’s license for lodging or commercial cannabis",
      "limited",
      "not a general license for every industry",
    ],
    [
      "Redwood City",
      "San Mateo",
      "Check whether you need a San Mateo County business license",
      "prompt",
      "zoning conformance review",
    ],
    [
      "Stockton",
      "San Joaquin",
      "Obtain the San Joaquin County business license",
      "required",
      "within 90 days after expiration",
    ],
    [
      "Hollister",
      "San Benito",
      "Obtain and renew the San Benito County business license",
      "required",
      "display the license",
    ],
    [
      "Yreka",
      "Siskiyou",
      "Obtain the Siskiyou County business license",
      "required",
      "month before the renewal date",
    ],
    ["Davis", "Yolo", "Obtain the Yolo County business license", "required", "Yolo Builds"],
  ] as const;
  const asOf = "2026-12-10";
  const profile = (city: string, county: string, inUnincorporatedArea?: boolean): BusinessProfile => ({
    state: "CA",
    city,
    county,
    inUnincorporatedArea,
    entityType: "llc",
    naics: "541511",
  });
  const items = (p: BusinessProfile) => evaluate(p, { asOf }).items;
  const license = (p: BusinessProfile) =>
    items(p).find((i) => i.ruleId === "local.seeded-county" && i.obligationType === "business_license");
  const calendar = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  describe("Verified California county business licensing", () => {
    it.each(cases)("scopes the county license for %s", (city, county, title, mode, detail) => {
      const base = profile(city, county, true);
      const outside = mode === "limited" ? { ...base, activities: ["lodging"] } : base;
      expect(license(outside)).toMatchObject({
        title,
        jurisdiction: "county",
        provenance: {
          checkedOn: expect.toSatisfy(
            (on: string) =>
              on >=
              (county === "San Joaquin"
                ? "2026-12-14"
                : county === "Alameda"
                  ? "2026-12-12"
                  : ["El Dorado", "San Benito"].includes(county)
                    ? "2026-12-11"
                    : asOf),
          ),
        },
      });
      expect(license(outside)?.description).toContain(detail);
      if (mode === "required") {
        expect(license(outside)?.kind).not.toBe("prompt");
      } else {
        expect(license(outside)?.kind).toBe("prompt");
      }
      expect(license({ ...outside, inUnincorporatedArea: false })).toBeUndefined();
      if (county === "San Benito") {
        expect(
          calendar(outside)
            .filter((e) => e.title === title)
            .map((e) => e.date),
        ).toEqual(["2027-06-30"]);
      } else if (county !== "Alameda") {
        expect(calendar(outside).some((e) => e.title === title)).toBe(false);
      }
    });

    it("keeps Newark's city license and omits the county license for a city-only business", () => {
      const p = profile("Newark", "Alameda");
      expect(license(p)).toBeUndefined();
      expect(
        items(p).some(
          (i) => i.jurisdiction === "city" && i.title.includes("Newark business tax certificate"),
        ),
      ).toBe(true);
    });

    it("includes Alameda County for an explicit unincorporated worksite without assigning one renewal date", () => {
      const p = { ...profile("Newark", "Alameda", false), activities: ["unincorporated-alameda-site"] };
      const title = cases[0][2];
      expect(license(p)?.reason).toContain("conducts work");
      expect(license(p)?.description).toContain("by March 1");
      expect(calendar(p).some((e) => e.title === title)).toBe(false);
      expect(calendar(profile("Newark", "Alameda")).some((e) => e.title === title)).toBe(false);
    });

    it("does not create definite requirements or dated renewals when Alameda's boundary is unknown", () => {
      const p = profile("Unknown place", "Alameda");
      expect(license(p)?.kind).toBe("prompt");
      expect(calendar(p).some((e) => e.title === cases[0][2])).toBe(false);
    });

    it("does not assign Monterey's specialized license to unrelated retail activity", () => {
      const p = { ...profile("Salinas", "Monterey", true), naics: "445110", activities: ["retail"] };
      expect(license(p)).toBeUndefined();
      expect(license({ ...p, naics: "721110" })).toBeDefined();
      expect(license({ ...p, activities: ["commercial-cannabis"] })).toBeDefined();
    });
  });
}

// california-county-license-audit-47.test.ts
{
  const cases = [
    [
      "Markleeville",
      "Alpine",
      "Use Alpine County Planning for business licensing and renewal",
      "prompt",
      "previously processed by Finance",
    ],
    [
      "Bakersfield",
      "Kern",
      "Check Kern County Sheriff licensing for regulated business activities",
      "prompt",
      "only if your activity is in a category",
    ],
    [
      "Ukiah",
      "Mendocino",
      "Obtain and renew a Mendocino County business license",
      "required",
      "Treasurer-Tax Collector’s application",
    ],
    [
      "Roseville",
      "Placer",
      "Obtain the Placer County business license for unincorporated activity",
      "required",
      "separate special license review",
    ],
    [
      "Fairfield",
      "Solano",
      "Check whether to obtain and renew a Solano County business license",
      "prompt",
      "before submitting",
    ],
    [
      "Modesto",
      "Stanislaus",
      "Apply for a Stanislaus County business license at a covered unincorporated location",
      "required",
      "County Tax Collector handles renewals",
    ],
    [
      "Oxnard",
      "Ventura",
      "Obtain the Ventura County business tax certificate for unincorporated operations",
      "required",
      "deliver, solicit, or operate",
    ],
    [
      "Marysville",
      "Yuba",
      "Check Yuba County’s limited list of licensed unincorporated business types",
      "prompt",
      "other business types do not need this license",
    ],
  ] as const;
  const noGeneralLicense = [
    ["Chico", "Butte", "https://www.buttecounty.net/207/Business-Licenses-Permits"],
    ["Sonora", "Tuolumne", "https://www.tuolumnecounty.ca.gov/1680/Starting-a-Business-Toolkit"],
  ] as const;
  const asOf = "2026-12-10";
  const profile = (city: string, county: string, inUnincorporatedArea?: boolean): BusinessProfile => ({
    state: "CA",
    city,
    county,
    entityType: "llc",
    inUnincorporatedArea,
  });
  const plan = (p: BusinessProfile) => evaluate(p, { asOf }).items;
  const countyLicense = (p: BusinessProfile) =>
    plan(p).find((i) => i.ruleId === "local.seeded-county" && i.obligationType === "business_license");
  const generic = (p: BusinessProfile) => plan(p).find((i) => i.ruleId === "local.business-license");
  describe("Additional verified California county business licensing", () => {
    it.each(cases)(
      "scopes licensing to covered unincorporated activity in %s",
      (city, county, title, mode, detail) => {
        const p = profile(city, county, true);
        const license = countyLicense(p);
        expect(license).toMatchObject({
          title,
          jurisdiction: "county",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(license?.description).toContain(detail);
        if (mode === "required") {
          expect(license?.kind).not.toBe("prompt");
          expect(generic(p)).toBeUndefined();
        } else {
          expect(license?.kind).toBe("prompt");
        }
        expect(countyLicense(profile(city, county, false))).toBeUndefined();
        expect(
          buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
        ).toBe(false);
      },
    );

    it.each(noGeneralLicense)(
      "removes only the nonexistent county general license around %s",
      (city, county, source) => {
        const p = profile(city, county, true);
        const seed = findCounty("CA", county);
        expect(seed?.notRequired).toContain("business_license");
        expect(seed?.sourceUrl).toContain(source);
        expect(generic(p)).toBeUndefined();
        expect(countyLicense(p)).toBeUndefined();
        expect(plan(p).some((i) => i.ruleId === "local.seeded-county")).toBe(true);
        const cityPlan = plan(profile(city, county, false));
        expect(
          cityPlan.some(
            (i) =>
              i.jurisdiction === "city" &&
              (i.obligationType === "business_license" || i.ruleId === "local.business-license"),
          ),
        ).toBe(true);
      },
    );

    it("does not infer a definitive Placer license from an unknown place", () => {
      const p = profile("Unknown place", "Placer");
      expect(countyLicense(p)?.kind).toBe("prompt");
    });
  });
}
