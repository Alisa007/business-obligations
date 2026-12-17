import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Riverbank",
    "Stanislaus",
    "sidewalk-vending",
    "Get Riverbank’s nonmotorized sidewalk vending permit",
    "https://www.riverbank.org/638/Sidewalk-Vending",
  ],
  [
    "Ripon",
    "San Joaquin",
    "sidewalk-vending",
    "Get Ripon’s sidewalk vending permit",
    "https://www.cityofripon.org/DocumentCenter/View/439/Sidewalk-Vending-Permit-Application-PDF#page=1",
  ],
  [
    "Oakdale",
    "Stanislaus",
    "sidewalk-vending",
    "Apply for Oakdale’s annual permit for a sidewalk food cart",
    "https://ecode360.com/35224424",
  ],
  [
    "Escalon",
    "San Joaquin",
    "sidewalk-vending",
    "Check Escalon’s sidewalk vending location rules",
    "https://ecode360.com/48005162",
  ],
  [
    "Lodi",
    "San Joaquin",
    "sidewalk-vending",
    "Apply through Lodi’s sidewalk vending process",
    "https://www.lodi.gov/2494/Food-Vendor-Permits",
  ],
  [
    "Stockton",
    "San Joaquin",
    "sidewalk-vending",
    "Use Stockton’s sidewalk vendor business license process",
    "https://ecode360.com/49055294",
  ],
  [
    "Lodi",
    "San Joaquin",
    "food-truck",
    "Apply for Lodi’s food truck permit",
    "https://www.lodi.gov/2494/Food-Vendor-Permits",
  ],
  [
    "Tracy",
    "San Joaquin",
    "food-truck",
    "Get Tracy’s Mobile Food Vendor License",
    "https://www.cityoftracy.org/Departments/Community-and-Economic-Development/Planning/Development-Permit-Process/Mobile-Food-Vendor-License",
  ],
  [
    "Lathrop",
    "San Joaquin",
    "food-truck",
    "File Lathrop’s Motorized Food Wagon application",
    "https://www.ci.lathrop.ca.us/finance/page/business-license-tax",
  ],
  [
    "Galt",
    "Sacramento",
    "food-truck",
    "Apply for Galt’s Mobile Food Vendor Permit",
    "https://www.cityofgalt.org/government/community-development/planning/planning-division-forms-handouts",
  ],
] as const;
describe("California city vending approval paths (batch 187)", () => {
  it.each(rows)(
    "limits %s vending guidance to the stated jurisdiction and activity",
    (city, county, activity, title, source) => {
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        homeBased: false,
        entityType: "llc",
        naics: "722330",
        activities: [activity],
      };
      const get = (p: BusinessProfile) => evaluate(p, { asOf: date }).items.find((x) => x.title === title);
      const item = get(p);
      expect(item).toMatchObject({
        jurisdiction: "city",
        kind: "prompt",
        obligationType: "business_license",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(JSON.stringify(item)).toContain(source);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(
        get({ ...p, activities: [activity === "food-truck" ? "sidewalk-vending" : "food-truck"] }),
      ).toBeUndefined();
      expect(get({ ...p, inUnincorporatedArea: true })).toBeUndefined();
      expect(get({ ...p, city: "Fremont", county: "Alameda" })).toBeUndefined();
      if (city === "Oakdale") {
        expect(get({ ...p, naics: "453998", foodService: false })).toBeUndefined();
      }
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );
});
