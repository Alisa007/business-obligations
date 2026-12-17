import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Whittier",
    "Los Angeles",
    false,
    "zoning",
    "Get Whittier Planning approval for a commercial business site",
    "https://www.cityofwhittier.org/government/finance/business-license",
  ],
  [
    "Baldwin Park",
    "Los Angeles",
    false,
    "certificate_of_occupancy",
    "Start Baldwin Park occupancy and zoning review for a commercial site",
    "https://www.baldwinpark.com/178/Business-Licenses",
  ],
  [
    "Baldwin Park",
    "Los Angeles",
    true,
    "home_occupation",
    "Use the Baldwin Park home occupation permit pathway",
    "https://www.baldwinpark.com/178/Business-Licenses",
  ],
  [
    "Covina",
    "Los Angeles",
    null,
    "zoning",
    "File Covina zone clearance before applying for the city license",
    "https://covinaca.gov/business/doing-business-with-the-city/licenses/",
  ],
  [
    "Claremont",
    "Los Angeles",
    true,
    "home_occupation",
    "Obtain a Claremont home occupation permit before opening",
    "https://www.claremontca.gov/Business-Development/Business/Business-License/Apply-for-a-Business-License",
  ],
  [
    "San Dimas",
    "Los Angeles",
    true,
    "home_occupation",
    "File the San Dimas home occupation permit with the business license",
    "https://files.sandimasca.gov/departments/administrative_services/finance_division/business_license___related_permits.php",
  ],
  [
    "Chino Hills",
    "San Bernardino",
    false,
    "zoning",
    "Obtain Chino Hills land use clearance before the commercial license",
    "https://www.chinohills.org/36/Business-Licenses",
  ],
  [
    "Chino Hills",
    "San Bernardino",
    true,
    "home_occupation",
    "Obtain the Chino Hills home occupation certificate before licensing",
    "https://www.chinohills.org/36/Business-Licenses",
  ],
  [
    "Upland",
    "San Bernardino",
    false,
    "certificate_of_occupancy",
    "Clear Upland commercial zoning and occupancy before the business license",
    "https://uplandca.gov/HDL%20Submittal%20Instructions%20Revised%20%283%29.pdf?t=202604071425010",
  ],
  [
    "Upland",
    "San Bernardino",
    true,
    "home_occupation",
    "Submit Upland's home occupation application for residential zoning clearance",
    "https://uplandca.gov/HDL%20Submittal%20Instructions%20Revised%20%283%29.pdf?t=202604071425010",
  ],
] as const;
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((item) => item.title === title);
describe("California premises approvals (batch 168)", () => {
  it.each(rows)(
    "checks scope, sources, translation and calendar in %s",
    (city, county, home, obligationType, title, url) => {
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        homeBased: home ?? false,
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
      if (home !== null) {
        expect(find({ ...p, homeBased: !home }, title)).toBeUndefined();
      } else {
        expect(find({ ...p, homeBased: true }, title)).toBeDefined();
      }
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );
});
