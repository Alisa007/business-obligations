import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-event-paths-225.test.ts
{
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
    it.each(cases)(
      "scopes the current official %s form to the applicable activity",
      (name, source, title) => {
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
      },
    );
  });
}

// california-event-paths-227.test.ts
{
  const cases = [
    [
      "Alpine",
      "Markleeville",
      "https://www.alpinecountyca.gov/296/Temporary-Food-Facilities",
      "Check Alpine County’s temporary food vendor permit",
    ],
    [
      "Inyo",
      "Bishop",
      "https://www.inyocounty.us/services/environmental-health",
      "Check Inyo County’s temporary food vendor permit",
    ],
    [
      "Mariposa",
      "Mariposa",
      "https://www.mariposacounty.gov/2513/Community-Food-Events",
      "Check Mariposa County’s temporary food vendor permit",
    ],
    [
      "Modoc",
      "Alturas",
      "https://www.countyofmodoc.gov/817/Community-Event-Application",
      "Check Modoc County’s temporary food vendor permit",
    ],
    [
      "Mono",
      "Mammoth Lakes",
      "https://www.monocounty.ca.gov/1983/Community-Food-Events",
      "Check Mono County’s temporary food vendor permit",
    ],
    [
      "Plumas",
      "Portola",
      "https://plumascounty.us/341/Community-Events-Temporary-Food-Faciliti",
      "Check Plumas County’s temporary food vendor permit",
    ],
    [
      "San Benito",
      "Hollister",
      "https://hhsa.sanbenitocountyca.gov/wp-content/uploads/2015/12/TEMPORARY-FOOD-PERMIT-APPLICATION.pdf",
      "Check San Benito County’s temporary food vendor permit",
    ],
    [
      "San Joaquin",
      "Stockton",
      "https://permits.sjgov.org/Departments/Environmental-Health/Food-Program/Temporary-Events/Existing-Temporary-Event",
      "Check San Joaquin County’s temporary food vendor permit",
    ],
    [
      "Solano",
      "Fairfield",
      "https://www.solanocounty.gov/government/resource-management/environmental-health/special-events",
      "Check Solano County’s temporary food vendor permit",
    ],
    [
      "Tuolumne",
      "Sonora",
      "https://www.tuolumnecounty.ca.gov/247/Safe-Food",
      "Check Tuolumne County’s temporary food vendor permit",
    ],
  ] as const;
  describe("California county event food permits (batch 227)", () => {
    it.each(cases)(
      "shows the %s permit only for the relevant event activity",
      (county, city, source, title) => {
        const p: BusinessProfile = { state: "CA", city, county, entityType: "llc" };
        const vendor: BusinessProfile = { ...p, activities: ["food-booth"] };
        const find = (profile: BusinessProfile) => evaluate(profile).items.find((i) => i.title === title);
        const row = find(vendor);
        expect(row).toMatchObject({
          jurisdiction: "county",
          obligationType: "food_permit",
          frequency: "per_event",
        });
        expect(row?.url).toContain(source);
        expect(find(p)).toBeUndefined();
        expect(find({ ...p, activities: ["food-truck"] })).toBeUndefined();
        expect(localizeText(row!.description, es)).not.toBe(row!.description);
        expect(
          buildCalendar(vendor, { from: "2026-12-15", to: "2027-12-15" }).events.some(
            (e) => e.itemId === row?.id,
          ),
        ).toBe(false);
      },
    );
  });
}
