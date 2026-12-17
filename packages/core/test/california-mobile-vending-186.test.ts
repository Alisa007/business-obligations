import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Oakdale",
    "Stanislaus",
    true,
    "business_license",
    "Check Oakdale’s site approval before operating a food truck",
    "https://ecode360.com/35227371",
  ],
  [
    "Riverbank",
    "Stanislaus",
    true,
    "business_license",
    "Get Riverbank’s mobile food vending permit",
    "https://codelibrary.amlegal.com/codes/riverbank/latest/riverbank_ca/0-0-0-36463",
  ],
  [
    "Waterford",
    "Stanislaus",
    true,
    "business_license",
    "Check Waterford’s mobile food vending and site permits",
    "https://ecode360.com/42949001",
  ],
  [
    "Escalon",
    "San Joaquin",
    true,
    "business_license",
    "Apply for and renew Escalon’s mobile food permit to operate",
    "https://ecode360.com/48005162",
  ],
  [
    "Turlock",
    "Stanislaus",
    true,
    "business_license",
    "Get Turlock’s Mobile Food Facility Permit for a private vending site",
    "https://ecode360.com/46972775",
  ],
  [
    "Patterson",
    "Stanislaus",
    true,
    "business_license",
    "Get Patterson’s city approvals for a motorized food wagon",
    "https://ecode360.com/47678128",
  ],
  [
    "Oakdale",
    "Stanislaus",
    false,
    "certificate_of_occupancy",
    "Clear Oakdale zoning and occupancy before using a commercial site",
    "https://ecode360.com/35225322",
  ],
  [
    "Hughson",
    "Stanislaus",
    false,
    "zoning",
    "Confirm Hughson zoning before licensing a commercial site",
    "https://www.cityofhughsonca.gov/media/2201#page=1",
  ],
  [
    "Waterford",
    "Stanislaus",
    false,
    "zoning",
    "Confirm Waterford zoning, health and fire approvals for a permanent site",
    "https://cityofwaterford.org/business/",
  ],
  [
    "Newman",
    "Stanislaus",
    false,
    "certificate_of_occupancy",
    "Arrange Newman’s occupancy inspection for an in-city commercial license",
    "https://cityofnewman.gov/departments/finance-department/business-license/",
  ],
] as const;
describe("California mobile vending and commercial permitting (batch 186)", () => {
  it.each(rows)(
    "limits %s guidance to the correct location and business",
    (city, county, mobile, kind, title, source) => {
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        homeBased: false,
        entityType: "llc",
        naics: mobile ? "722330" : "541511",
        activities: mobile ? ["food-truck"] : [],
      };
      const get = (p: BusinessProfile) =>
        evaluate(p, { asOf: date }).items.find((item) => item.title === title);
      const item = get(p);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: kind,
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(JSON.stringify(item)).toContain(source);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(get({ ...p, city: "Fremont", county: "Alameda" })).toBeUndefined();
      expect(get({ ...p, inUnincorporatedArea: true })).toBeUndefined();
      if (mobile) {
        expect(get({ ...p, activities: ["sidewalk-vending"] })).toBeUndefined();
      } else {
        expect(get({ ...p, homeBased: true })).toBeUndefined();
      }
      expect(
        buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((event) => event.title === title),
      ).toBe(false);
    },
  );
});
