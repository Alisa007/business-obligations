import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
const rows = [
  [
    "Victorville",
    true,
    "business_license",
    "Apply for Victorville rental licensing and the initial exterior inspection",
    "https://www.victorvilleca.gov/Government/City-Departments/Business-License-Division/Rental-Property-Businesses",
  ],
  [
    "Victorville",
    true,
    "business_license",
    "Renew the Victorville residential rental license under the current inspection rules",
    "https://library.municode.com/CA/Victorville/codes/Code_of_Ordinances?nodeId=16674",
  ],
  [
    "Barstow",
    true,
    "business_license",
    "Register covered Barstow residential rentals for the initial inspection",
    "https://www.barstowca.org/departments/community-development-department/building-safety/annual-rental-property-program",
  ],
  [
    "Barstow",
    true,
    "business_license",
    "Maintain the Barstow Annual Rental Permit and inspection status",
    "https://www.barstowca.org/home/showpublisheddocument/9291/638846343619970000",
  ],
  [
    "Twentynine Palms",
    false,
    "zoning",
    "Get Twentynine Palms vacation rental approval before listing",
    "https://www.ci.twentynine-palms.ca.us/index.asp?DE=8587AE9A-0D94-450F-9DE2-683DD8F40D34&SEC=EB1D27E0-F23C-40D0-9CEA-4C59CE57EF38",
  ],
  [
    "Twentynine Palms",
    false,
    "business_license",
    "Renew Twentynine Palms vacation rental approval with current training",
    "https://www.ci.twentynine-palms.ca.us/index.asp?DE=9B79BBF9-6751-47C1-94B1-7CFB98D6C538&SEC=EB1D27E0-F23C-40D0-9CEA-4C59CE57EF38",
  ],
  [
    "Needles",
    false,
    "zoning",
    "Obtain both Needles short-term rental approvals",
    "https://cityofneedles.com/departments/development-services/code-enforcement/short-term-rentals/",
  ],
  [
    "Needles",
    false,
    "business_license",
    "Use the Needles short-term rental business license renewal form",
    "https://cityofneedles.com/departments/customer-utilities-services/business-license/",
  ],
  [
    "Big Bear Lake",
    false,
    "zoning",
    "Register a Big Bear Lake vacation rental and complete the city approval process",
    "https://bigbearlake.gov/index.php/en/services-main/transient-private-home-rentals",
  ],
  [
    "Big Bear Lake",
    false,
    "business_license",
    "Renew the Big Bear Lake vacation rental license before expiration",
    "https://bigbearlake.gov/index.php/en/services-main/transient-private-home-rentals",
  ],
] as const;

describe("San Bernardino city rental licensing and renewal (batch 173)", () => {
  it.each(rows)("scopes %s to the correct rental type", (city, longTerm, type, title, url) => {
    const p: BusinessProfile = {
      state: "CA",
      county: "San Bernardino",
      city,
      entityType: "llc",
      naics: "531110",
      activities: longTerm ? ["long-term-residential-rental"] : ["short-term-rental"],
    };
    const find = (profile: BusinessProfile) =>
      evaluate(profile, { asOf: date }).items.find((item) => item.title === title);
    const item = find(p);
    expect(item).toMatchObject({
      jurisdiction: "city",
      obligationType: type,
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
    });
    expect(item?.url).toContain(url);
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
    expect(
      find({ ...p, activities: longTerm ? ["short-term-rental"] : ["long-term-residential-rental"] }),
    ).toBeUndefined();
    if (longTerm) {
      expect(find({ ...p, activities: ["long-term-residential-rental", "short-term-rental"] })).toBeDefined();
    }
    expect(find({ ...p, city: "Los Angeles", county: "Los Angeles" })).toBeUndefined();
    expect(find({ ...p, inUnincorporatedArea: true })).toBeUndefined();
    expect(
      buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((event) => event.title === title),
    ).toBe(false);
  });
});
