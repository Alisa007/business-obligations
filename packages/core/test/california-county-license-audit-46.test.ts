import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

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
      items(p).some((i) => i.jurisdiction === "city" && i.title.includes("Newark business tax certificate")),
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
