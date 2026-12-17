import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Ceres",
    "Stanislaus",
    "city",
    "sidewalk-vending",
    "Apply for Ceres’s sidewalk vendor permit",
    "https://ceres.gov/195/Permit-Forms",
  ],
  [
    "Ceres",
    "Stanislaus",
    "city",
    "food-truck",
    "Check the Ceres permit for a motorized food vendor",
    "https://www.ceres.gov/AgendaCenter/ViewFile/Agenda/_01082024-558#page=17",
  ],
  [
    "Rancho Cordova",
    "Sacramento",
    "city",
    "sidewalk-vending",
    "Apply for Rancho Cordova’s nonmotorized sidewalk vendor permit",
    "https://www.cityofranchocordova.org/businesses/business-resources/apply-for-a-license-or-permit-businesses",
  ],
  [
    "Lathrop",
    "San Joaquin",
    "city",
    "sidewalk-vending",
    "File Lathrop’s sidewalk vending permit application",
    "https://ecode360.com/44295111",
  ],
  [
    "Elk Grove",
    "Sacramento",
    "city",
    "sidewalk-vending",
    "Use Elk Grove’s business license process for sidewalk or park vending",
    "https://ecode360.com/50235736",
  ],
  [
    "Elk Grove",
    "Sacramento",
    "city",
    "food-truck",
    "Get Elk Grove’s special business license for a mobile food truck",
    "https://ecode360.com/50234168",
  ],
  [
    "West Sacramento",
    "Yolo",
    "city",
    "food-truck",
    "Apply for West Sacramento’s itinerant vendor permit for a food truck",
    "https://www.cityofwestsacramento.org/government/departments/community-development/business-licenses/itinerant-vendor-permits",
  ],
  [
    "Sacramento",
    "Sacramento",
    "city",
    "food-truck",
    "Check Sacramento’s special business permits for food trucks",
    "https://www.cityofsacramento.gov/finance/revenue/special-business-permits",
  ],
  [
    "",
    "Sacramento",
    "county",
    "sidewalk-vending",
    "Get the Sacramento County sidewalk vendor business license outside city limits",
    "https://economic.saccounty.gov/us/en/sidewalk-vending-program.html",
  ],
  [
    "",
    "Stanislaus",
    "county",
    "food-truck",
    "Check Stanislaus County’s itinerant vendor permit outside city limits",
    "https://ecode360.com/43726455",
  ],
] as const;
describe("California city and county vending jurisdictions (batch 188)", () => {
  it.each(rows)(
    "limits %s %s vending guidance to the correct area",
    (city, county, jurisdiction, activity, title, source) => {
      const p: BusinessProfile = {
        state: "CA",
        city: city || (county === "Sacramento" ? "Sacramento" : "Modesto"),
        county,
        homeBased: false,
        entityType: "llc",
        naics: "722330",
        activities: [activity],
        inUnincorporatedArea: jurisdiction === "county",
      };
      const get = (p: BusinessProfile) => evaluate(p, { asOf: date }).items.find((x) => x.title === title);
      const item = get(p);
      expect(item).toMatchObject({
        jurisdiction,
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
      expect(
        get({
          ...p,
          inUnincorporatedArea: !p.inUnincorporatedArea,
        }),
      ).toBeUndefined();
      expect(get({ ...p, city: "Fremont", county: "Alameda" })).toBeUndefined();
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );
});
