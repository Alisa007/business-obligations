import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Mendocino",
    "https://www.mendocinocounty.gov/All-Departments/Health-Services/Environmental-Health/Consumer-Protection#section-4",
    "Check Mendocino County’s temporary food booth permit",
  ],
  [
    "Humboldt",
    "https://humboldtgov.org/DocumentCenter/View/51814/TFF-Permit-Application-PDF",
    "Check Humboldt County’s temporary food booth permit",
  ],
  [
    "Lake",
    "https://www.lakecountyca.gov/DocumentCenter/View/1157/Vendor-Permit-Application-PDF",
    "Check Lake County’s temporary food booth permit",
  ],
  [
    "Napa",
    "https://www.napacounty.gov/DocumentCenter/View/3841/Temporary-Event-Food-Vendor-Application",
    "Check Napa County’s temporary food booth permit",
  ],
  [
    "Marin",
    "https://www.marincounty.gov/departments/cda/env-health-svcs/prgm-food/tff",
    "Check Marin County’s temporary food booth permit",
  ],
  [
    "Del Norte",
    "https://www.co.del-norte.ca.us/media/CDD/Environmental%20Health/Temporary%20Food%20Facility%20Checklist%202021.pdf",
    "Check Del Norte County’s temporary food booth permit",
  ],
  [
    "Trinity",
    "https://www.trinitycounty.org/DocumentCenter/View/1740/Temporary-Food-Facility-Application-PDF",
    "Check Trinity County’s temporary food booth permit",
  ],
  [
    "Colusa",
    "https://www.countyofcolusaca.gov/1063/Community-Events-Temporary-Food-Facilite",
    "Check Colusa County’s temporary food booth permit",
  ],
  [
    "Nevada",
    "https://www.nevadacountyca.gov/2099/Temporary-Food-Facilities-TFFs",
    "Check Nevada County’s temporary food booth permit",
  ],
  [
    "Lindsay",
    "https://lindsay.ca.us/DocumentCenter/View/1507/Mobile-Vending-Applicationpdf",
    "Obtain Lindsay’s Mobile Vending Permit for a food truck",
  ],
] as const;

describe("California temporary food application paths (batch 225)", () => {
  it.each(cases)("scopes the current official %s form to the applicable activity", (name, source, title) => {
    const cityRule = name === "Lindsay";
    const location = { state: "CA", county: cityRule ? "Tulare" : name, entityType: "llc" } as const;
    const cities = {
      Mendocino: "Ukiah",
      Humboldt: "Eureka",
      Lake: "Lakeport",
      Napa: "Napa",
      Marin: "San Rafael",
      "Del Norte": "Crescent City",
      Trinity: "Weaverville",
      Colusa: "Colusa",
      Nevada: "Nevada City",
      Lindsay: "Lindsay",
    };
    const base: BusinessProfile = { ...location, city: cities[name] };
    const profile: BusinessProfile = { ...base, activities: cityRule ? ["food-truck"] : ["food-booth"] };
    const item = (p: BusinessProfile) => evaluate(p).items.find((i) => i.title === title);
    const field = item(profile);
    expect(field?.url).toContain(source);
    expect(field?.jurisdiction).toBe(cityRule ? "city" : "county");
    if (!cityRule) {
      expect(field?.obligationType).toBe("food_permit");
    }
    expect(item(base)).toBeUndefined();
    if (cityRule) {
      expect(item({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
      expect(item({ ...profile, activities: ["sidewalk-vending"] })).toBeUndefined();
    }
    expect(localizeText(field!.description, es)).not.toBe(field!.description);
    expect(
      buildCalendar(profile, { from: "2026-12-14", to: "2027-12-14" }).events.some(
        (e) => e.itemId === field?.id,
      ),
    ).toBe(false);
  });
});
