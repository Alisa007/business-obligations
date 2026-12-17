import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Hesperia",
    false,
    "certificate_of_occupancy",
    "Get Hesperia's certificate of occupancy for a commercial or industrial site",
    "https://hesperiaca.gov/129/Business-Center",
  ],
  [
    "Hesperia",
    true,
    "home_occupation",
    "Complete Hesperia's home occupation section on the license form",
    "https://hesperiaca.gov/129/Business-Center",
  ],
  [
    "Loma Linda",
    true,
    "home_occupation",
    "Obtain Loma Linda's Home Occupation Permit",
    "https://www.lomalinda-ca.gov/business/business_licence",
  ],
  [
    "Loma Linda",
    false,
    "zoning",
    "Obtain Loma Linda zoning clearance for a commercial or industrial site",
    "https://www.lomalinda-ca.gov/business/business_licence",
  ],
  [
    "Montclair",
    true,
    "home_occupation",
    "File Montclair's Home Occupation Permit application",
    "https://storage.googleapis.com/proudcity/montclairca/uploads/2021/03/HomeOccupationPermitApplic.pdf",
  ],
  [
    "Grand Terrace",
    true,
    "home_occupation",
    "Submit a floor plan and letter for Grand Terrace's Home Occupation Permit",
    "https://www.grandterrace-ca.gov/business",
  ],
  [
    "Yucca Valley",
    true,
    "home_occupation",
    "Check Yucca Valley's prior review for certain home occupations",
    "https://www.yucca-valley.org/our-town/departments/community-development/planning/applications",
  ],
  [
    "Yucca Valley",
    false,
    "zoning",
    "Check Yucca Valley Land Use Compliance Review before changing a commercial site",
    "https://www.yucca-valley.org/our-town/departments/community-development/planning/applications",
  ],
] as const;
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((item) => item.title === title);
describe("California premises approvals (batch 171)", () => {
  it.each(rows)(
    "checks scope, sources, translation and calendar in %s",
    (city, home, obligationType, title, url) => {
      const p: BusinessProfile = {
        state: "CA",
        city,
        county: "San Bernardino",
        homeBased: home,
        entityType: "llc",
        naics: "541511",
      };
      const item = find(p, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType,
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(JSON.stringify(item)).toContain(url);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(find({ ...p, city: "Los Angeles" }, title)).toBeUndefined();
      expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(find({ ...p, homeBased: !home }, title)).toBeUndefined();
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );
});

describe("corrected registration and county lodging tax", () => {
  const p: BusinessProfile = {
    state: "CA",
    county: "San Bernardino",
    city: "Yucca Valley",
    entityType: "llc",
    naics: "721110",
  };
  it("uses both parts of the Yucca Valley registration exclusion", () => {
    const item = find(p, "Obtain and renew a Yucca Valley business registration certificate");
    expect(item?.description).toContain("both conditions");
    expect(item?.description).toContain("$1,500");
    expect(localizeText(item?.description ?? "", es)).toContain("ambas condiciones");
    expect(JSON.stringify(item)).toContain("0-0-0-1449");
    expect(item?.cost.basis).toBe("varies");
  });
  it("separates unincorporated lodging returns from town filings and avoids a false date", () => {
    const title = "Check San Bernardino County's quarterly lodging tax return";
    expect(find(p, title)).toBeUndefined();
    const outside = { ...p, inUnincorporatedArea: true };
    const item = find(outside, title);
    expect(item).toMatchObject({ jurisdiction: "county", obligationType: "lodging_tax", kind: "prompt" });
    expect(item?.description).toContain("last day of the month");
    expect(item?.description).toContain("file and pay immediately");
    expect(localizeText(item?.description ?? "", es)).toContain("trimestre");
    expect(find({ ...outside, naics: "541511" }, title)).toBeUndefined();
    expect(
      buildCalendar(outside, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title),
    ).toBe(false);
  });
});
