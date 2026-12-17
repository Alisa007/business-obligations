import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Rancho Cucamonga",
    "San Bernardino",
    true,
    "home_occupation",
    "Attach Rancho Cucamonga's home occupation permit application",
    "https://businesslicense.cityofrc.us/Apply/GettingStarted/BusinessLicense",
  ],
  [
    "Fontana",
    "San Bernardino",
    true,
    "home_occupation",
    "Use Fontana's home occupation permit checklist",
    "https://build.fontanaca.gov/DocumentCenter/View/8258/Home-Occupation-Permit-Checklist",
  ],
  [
    "Fontana",
    "San Bernardino",
    false,
    "certificate_of_occupancy",
    "Check Fontana's certificate of occupancy before opening a commercial site",
    "https://seniors.fontanaca.gov/DocumentCenter/View/30821/Application-for-New-Certificate-of-Occupancy-for-Existing-Building-PDF-",
  ],
  [
    "Ontario",
    "San Bernardino",
    true,
    "home_occupation",
    "Submit Ontario's home occupation permit with the business license application",
    "https://www.ontarioca.gov/government/financial-services/business-license/apply-business-license",
  ],
  [
    "Rialto",
    "San Bernardino",
    true,
    "home_occupation",
    "Obtain Rialto's separate home occupation permit and license",
    "https://www.rialtoca.gov/204/Business-Licensing",
  ],
  [
    "Colton",
    "San Bernardino",
    false,
    "certificate_of_occupancy",
    "Obtain Colton's Business Occupancy Permit before commercial licensing",
    "https://www.coltonca.gov/308/Business-License",
  ],
  [
    "Colton",
    "San Bernardino",
    true,
    "home_occupation",
    "Get Colton's Home Occupation Permit as well as the business license",
    "https://www.coltonca.gov/308/Business-License",
  ],
  [
    "Highland",
    "San Bernardino",
    true,
    "home_occupation",
    "Use Highland's Home Occupation license application",
    "https://www.highlandca.gov/185/Business-Licenses",
  ],
  [
    "Highland",
    "San Bernardino",
    false,
    "zoning",
    "Check Highland's occupancy and fire inspections for commercial licensing",
    "https://www.highlandca.gov/185/Business-Licenses",
  ],
  [
    "Redlands",
    "San Bernardino",
    true,
    "home_occupation",
    "Check Redlands' home occupation permit and child care exemption",
    "https://www.redlands.gov/home-occupations-and-child-care-homes/",
  ],
] as const;
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((item) => item.title === title);
describe("California premises approvals (batch 170)", () => {
  it.each(rows)(
    "checks scope, sources, translation and calendar in %s",
    (city, county, home, obligationType, title, url) => {
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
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
      if (city === "Ontario") {
        expect(item?.description).toContain("first opening");
        expect(item?.penalty?.basis).not.toBe("percent");
      }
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
