import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Shasta Lake",
    "Shasta",
    "Submit Shasta Lake’s home occupation application and affidavit",
    "https://www.cityofshastalake.gov/762/Business-Licenses",
    "city",
    "",
  ],
  [
    "Oroville",
    "Butte",
    "Submit Oroville’s home occupation and occupancy documents together",
    "https://www.orovilleca.gov/358/Home-Occupations",
    "city",
    "",
  ],
  [
    "Kingsburg",
    "Fresno",
    "Apply first for Kingsburg’s home occupation permit",
    "https://www.cityofkingsburg-ca.gov/DocumentCenter/View/82/Business-License-Guidelines-PDF#page=1",
    "city",
    "",
  ],
  [
    "Etna",
    "Siskiyou",
    "Check Etna’s City Clerk route for a home occupation permit",
    "https://ecode360.com/50325535",
    "city",
    "",
  ],
  [
    "Orland",
    "Glenn",
    "Use Orland’s Home Occupation Use Permit application",
    "https://www.cityoforland.com/wp-content/uploads/2021/06/Home-Occupation-Permit-Application-and-Instructions.pdf#page=1",
    "city",
    "",
  ],
  [
    "Biggs",
    "Butte",
    "Check the separate Biggs permit for a home business",
    "https://www.biggs-ca.gov/City-Services/Building--Planning/FAQs/",
    "city",
    "",
  ],
  [
    "Willows",
    "Glenn",
    "Check the Willows use permit before starting a home occupation",
    "https://ecode360.com/50401909",
    "city",
    "",
  ],
  [
    "Yreka",
    "Siskiyou",
    "Meet with Yreka Planning before submitting a home occupation permit",
    "https://ci.yreka.ca.us/361/Home-Occupation-Permits",
    "city",
    "",
  ],
  [
    "Magalia",
    "Butte",
    "Check Butte County’s home occupation permit for an unincorporated address",
    "https://www.buttecounty.net/207/Business-Licenses-Permits",
    "county",
    "Oroville",
  ],
  [
    "Lockeford",
    "San Joaquin",
    "Use San Joaquin County’s home occupation license category",
    "https://permits.sjgov.org/Departments/Community-Development/Planning-Division/FAQs",
    "county",
    "Stockton",
  ],
] as const;
describe("California home-business approvals (batch 207)", () => {
  it.each(rows)(
    "routes a covered home business in %s",
    (city, county, title, source, jurisdiction, incorporatedCity) => {
      const isCounty = jurisdiction === "county";
      const p: BusinessProfile = {
        state: "CA",
        county,
        city,
        homeBased: true,
        entityType: "llc",
        inUnincorporatedArea: isCounty,
      };
      const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
      const own = items(p).filter(
        (x) => x.jurisdiction === jurisdiction && x.obligationType === "home_occupation",
      );
      expect(own).toHaveLength(1);
      expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
      expect(JSON.stringify(own[0])).toContain(source);
      expect(localizeText(own[0]?.description ?? "", es)).not.toBe(own[0]?.description);
      expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
      expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
      expect(
        items({ ...p, city: incorporatedCity || city, inUnincorporatedArea: !isCounty }).some(
          (x) => x.title === title,
        ),
      ).toBe(false);
      expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
        false,
      );
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );
});
