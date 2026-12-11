import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCounty } from "../src/data";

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
        provenance: { checkedOn: ["Mendocino", "Solano"].includes(county) ? "2026-12-11" : asOf },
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
