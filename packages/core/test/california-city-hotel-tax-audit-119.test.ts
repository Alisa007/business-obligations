import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Corona", "Riverside", "File Corona’s monthly city hotel tax return", "hotel", "must receive"],
  [
    "Lancaster",
    "Los Angeles",
    "Use Lancaster’s monthly hotel lodging tax and tourism district filing",
    "hotel",
    "if the property is in the district",
  ],
  [
    "Palmdale",
    "Los Angeles",
    "File Palmdale’s monthly city hotel tax return even with no tax due",
    "hotel",
    "even if no tax is due",
  ],
  [
    "Pomona",
    "Los Angeles",
    "File Pomona’s monthly city lodging tax using the right return",
    "all",
    "separate short-term rental portal",
  ],
  [
    "Santa Clarita",
    "Los Angeles",
    "Check Santa Clarita’s city hotel tax filing period",
    "hotel",
    "quarterly city lodging return",
  ],
  [
    "Thousand Oaks",
    "Ventura",
    "File Thousand Oaks’ monthly city lodging tax and check the district assessment",
    "hotel",
    "next-business-day delinquency",
  ],
  [
    "Moreno Valley",
    "Riverside",
    "File Moreno Valley’s monthly city hotel tax return",
    "hotel",
    "last working day",
  ],
  ["Whittier", "Los Angeles", "File Whittier’s quarterly city lodging tax return", "all", "City Treasurer"],
  [
    "Hawthorne",
    "Los Angeles",
    "File Hawthorne’s quarterly city lodging tax return",
    "all",
    "short-term rental accounts",
  ],
  [
    "Redlands",
    "San Bernardino",
    "Check Redlands’ city hotel tax return and filing schedule",
    "hotel",
    "Revenue Division",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("California city lodging returns and local filing schedules", () => {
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
      const operator = hotel;
      const item = find(operator, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: "lodging_tax",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(item?.description).toContain(detail);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(find(apartment, title)).toBeUndefined();
      expect(Boolean(find(rental, title))).toBe(scope.startsWith("all"));
      expect(find({ ...operator, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(
        evaluate(operator, { asOf }).items.some(
          (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
        ),
      ).toBe(false);
      const events = buildCalendar(operator, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
        (e) => e.title === title,
      );
      expect(events).toEqual([]);
      expect(item?.kind).toBe("prompt");
      expect(item?.due).toBeUndefined();
    },
  );
});
