import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Artesia",
    "Los Angeles",
    "Check and file Artesia’s hotel lodging tax return",
    "hotel",
    "rents charged and received",
  ],
  [
    "Los Alamitos",
    "Orange",
    "Check and file Los Alamitos’s hotel lodging tax return",
    "hotel",
    "when you file",
  ],
  ["La Palma", "Orange", "Check and file La Palma’s lodging tax return", "all", "hosting-platform filings"],
  ["Stanton", "Orange", "Check and file Stanton’s hotel lodging tax return", "hotel", "full lodging tax"],
  ["La Mirada", "Los Angeles", "Check and file La Mirada’s hotel lodging tax return", "hotel", "when filing"],
  ["Cypress", "Orange", "Check and file Cypress’s hotel lodging tax return", "hotel", "Finance Director"],
  [
    "Seal Beach",
    "Orange",
    "Check and file Seal Beach’s lodging tax return",
    "all",
    "first day of the second month",
  ],
  [
    "Duarte",
    "Los Angeles",
    "Check and file Duarte’s hotel lodging tax return",
    "hotel",
    "Finance Department’s lodging tax form",
  ],
  ["Paramount", "Los Angeles", "Check and file Paramount’s hotel lodging tax return", "hotel", "City Clerk"],
  [
    "Monrovia",
    "Los Angeles",
    "Check and file Monrovia’s lodging tax return",
    "all",
    "separate rules for hosting platforms",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Los Angeles and Orange County cities municipal lodging tax coverage", () => {
  it.each(cases)(
    "routes %s lodging filing to the city and the correct operator",
    (city, county, title, scope, detail) => {
      const hotel: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        naics: "721110",
        inUnincorporatedArea: false,
      };
      const apartment = { ...hotel, naics: "531110" };
      const rental = { ...apartment, activities: ["short-term-rental"] };
      const item = find(hotel, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: "lodging_tax",
        provenance: {
          checkedOn: expect.toSatisfy((on: string) => on >= (city === "Los Alamitos" ? "2026-12-15" : asOf)),
        },
      });
      expect(item?.description).toContain(detail);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(find(apartment, title)).toBeUndefined();
      expect(Boolean(find(rental, title))).toBe(scope === "all");
      expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(
        evaluate(hotel, { asOf }).items.some(
          (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
        ),
      ).toBe(false);
      const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
        (e) => e.title === title,
      );
      expect(events).toEqual([]);
      expect(item?.kind).toBe("prompt");
      expect(item?.due).toBeUndefined();
    },
  );
});
