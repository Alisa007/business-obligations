import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Claremont",
    "Los Angeles",
    false,
    "zoning",
    "Get the Claremont Business Permit for a commercial location",
    "https://www.claremontca.gov/Business-Development/Business/Business-License/Apply-for-a-Business-License",
  ],
  [
    "La Mirada",
    "Los Angeles",
    false,
    "zoning",
    "Submit La Mirada's Commercial Zoning Review Form",
    "https://hdlprime.cityoflamirada.org/PrimeWeb/Apply/Apply1/BusinessLicense",
  ],
  [
    "La Mirada",
    "Los Angeles",
    true,
    "home_occupation",
    "Use La Mirada's home occupation permit and zoning application",
    "https://www.cityoflamirada.org/home/showpublisheddocument/12064/636494562407500000",
  ],
  [
    "Chino",
    "San Bernardino",
    true,
    "home_occupation",
    "Get Chino Planning's home occupation permit before license issuance",
    "https://cityofchino.org/DocumentCenter/View/1973/Business-License-Information-PDF",
  ],
  [
    "Azusa",
    "Los Angeles",
    true,
    "home_occupation",
    "Get Azusa Planning approval for a home occupation",
    "https://www.azusaca.gov/m/faq?cat=17",
  ],
  [
    "Azusa",
    "Los Angeles",
    false,
    "zoning",
    "Check Azusa Planning approval before your commercial business license is issued",
    "https://www.azusaca.gov/247/Business-Licensing",
  ],
  [
    "Arcadia",
    "Los Angeles",
    true,
    "home_occupation",
    "Obtain the Arcadia home occupation permit and business license",
    "https://www.arcadiaca.gov/government/development_services/business_license/permits_for_businesses/home_occupation_permit.php",
  ],
  [
    "Arcadia",
    "Los Angeles",
    false,
    "zoning",
    "Check Arcadia zoning clearance before a new or modified commercial license",
    "https://www.arcadiaca.gov/government/development_services/business_license/establishing_a_business.php",
  ],
  [
    "West Covina",
    "Los Angeles",
    false,
    "zoning",
    "Verify West Covina zoning for your proposed business address",
    "https://www.westcovina.gov/205/Starting-Your-Own-Business-in-West-Covin",
  ],
  [
    "Diamond Bar",
    "Los Angeles",
    null,
    "zoning",
    "File Diamond Bar zoning clearance for a new or relocated business",
    "https://www.diamondbarca.gov/DocumentCenter/View/11534/Business-License-and-Zoning-Clearance-Application-2026?bidId=",
  ],
] as const;
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((item) => item.title === title);
describe("California premises approvals (batch 169)", () => {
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
