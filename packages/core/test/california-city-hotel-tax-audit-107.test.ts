import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Chula Vista",
    "San Diego",
    "Use Chula Vista’s monthly city lodging tax return",
    "all",
    "longer occupancies",
  ],
  [
    "Escondido",
    "San Diego",
    "File Escondido’s monthly hotel or short-term rental lodging tax return",
    "all",
    "next business day",
  ],
  [
    "El Cajon",
    "San Diego",
    "File El Cajon’s city lodging tax return through its filing portal",
    "all",
    "city treasurer",
  ],
  [
    "Encinitas",
    "San Diego",
    "Check Encinitas’ separate lodging tax schedules for hotels and rentals",
    "all",
    "no rental activity",
  ],
  [
    "San Marcos",
    "San Diego",
    "Use San Marcos’ city hotel and bed-and-breakfast lodging tax return",
    "hotel",
    "bed-and-breakfasts",
  ],
  [
    "Santee",
    "San Diego",
    "Check Santee’s quarterly hotel lodging tax return and closeout",
    "hotel",
    "business stops operating",
  ],
  [
    "La Mesa",
    "San Diego",
    "Use La Mesa’s quarterly lodging tax form or online account",
    "hotel",
    "account number and PIN",
  ],
  [
    "National City",
    "San Diego",
    "Use National City’s monthly lodging tax return",
    "hotel",
    "payment becomes delinquent",
  ],
  [
    "Poway",
    "San Diego",
    "Check Poway’s city hotel lodging tax return and mailing cutoff",
    "hotel",
    "postmark and addressing",
  ],
  [
    "Del Mar",
    "San Diego",
    "Use Del Mar’s monthly city lodging tax filing for your property type",
    "all",
    "Rentalscape",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("San Diego County cities lodging tax filing coverage", () => {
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
      expect(Boolean(find(rental, title))).toBe(scope !== "hotel");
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
