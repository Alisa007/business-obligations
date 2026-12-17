import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
const rows = [
  [
    "Riverbank",
    "Stanislaus",
    true,
    "home_occupation",
    "Submit Riverbank’s Home Occupation Permit request",
    "https://www.riverbank.org/DocumentCenter/View/5082/Business-License-Application-Packet",
  ],
  [
    "Riverbank",
    "Stanislaus",
    false,
    "zoning",
    "Check Riverbank’s commercial site approvals before signing a lease",
    "https://www.riverbank.org/DocumentCenter/View/5082/Business-License-Application-Packet",
  ],
  [
    "Waterford",
    "Stanislaus",
    true,
    "home_occupation",
    "File Waterford’s Home Occupation Permit with the business license application",
    "https://cityofwaterford.org/business/business-licenses/",
  ],
  [
    "Waterford",
    "Stanislaus",
    false,
    "other",
    "Submit Waterford’s Fats, Oils and Grease application for a restaurant",
    "https://cityofwaterford.org/business/business-licenses/",
  ],
  [
    "Newman",
    "Stanislaus",
    true,
    "home_occupation",
    "Get Newman’s Planning approval for a home occupation",
    "https://gocodebook.com/library/us/ca/newman/chapter-5.20-home-occupations",
  ],
  [
    "Hughson",
    "Stanislaus",
    true,
    "home_occupation",
    "Check Hughson’s zoning approval for a home occupation",
    "https://ecode360.com/46736049",
  ],
  [
    "Escalon",
    "San Joaquin",
    true,
    "home_occupation",
    "Apply for Escalon’s Home Occupation Permit with the business license application",
    "https://ecode360.com/48004837",
  ],
  [
    "Ripon",
    "San Joaquin",
    true,
    "home_occupation",
    "Submit Ripon’s Home Occupation Permit application",
    "https://cityofripon.org/DocumentCenter/View/655#page=1",
  ],
  [
    "Ripon",
    "San Joaquin",
    false,
    "zoning",
    "Check zoning and schedule a fire inspection for a Ripon commercial site",
    "https://www.cityofripon.org/381/Step-2---Check-Clear-Zoning-Regulations",
  ],
  [
    "Modesto",
    "Stanislaus",
    null,
    "other",
    "Submit Modesto’s stormwater form before applying for or renewing a business license",
    "https://www.modestogov.com/2379/Business-License-Applications-and-Agreem",
  ],
] as const;
const itemFor = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((item) => item.title === title);

describe("California local license and premises guidance (batch 185)", () => {
  it.each(rows)(
    "scopes %s guidance to its actual premises and activity",
    (city, county, home, kind, title, source) => {
      const restaurant = title.includes("Fats, Oils and Grease");
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        homeBased: home ?? false,
        naics: restaurant ? "722511" : "541511",
      };
      const item = itemFor(p, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: kind,
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(JSON.stringify(item)).toContain(source);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(itemFor({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(itemFor({ ...p, city: "Fremont", county: "Alameda" }, title)).toBeUndefined();
      if (home !== null) {
        expect(itemFor({ ...p, homeBased: !home }, title)).toBeUndefined();
      } else {
        expect(itemFor({ ...p, homeBased: true }, title)).toBeDefined();
      }
      if (restaurant) {
        expect(itemFor({ ...p, naics: "541511" }, title)).toBeUndefined();
        expect(itemFor({ ...p, naics: "722511" }, title)?.description).toContain("$70 annual");
      }
      if (home) {
        expect(
          itemFor(
            { ...p, naics: "624410", industry: "childcare", activities: ["family-child-care-home"] },
            title,
          ),
        ).toBeUndefined();
      }
      expect(
        buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((event) => event.title === title),
      ).toBe(false);
    },
  );
});
