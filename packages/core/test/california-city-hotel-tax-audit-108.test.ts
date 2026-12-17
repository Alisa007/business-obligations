import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Vista",
    "San Diego",
    "Check Vista’s city lodging tax account for short-term rentals",
    "str",
    "correct property account",
  ],
  [
    "Coronado",
    "San Diego",
    "Check Coronado’s monthly city hotel lodging tax return",
    "hotel",
    "City Treasurer",
  ],
  [
    "Imperial Beach",
    "San Diego",
    "File Imperial Beach’s monthly city lodging tax return",
    "all",
    "return submission and payment",
  ],
  [
    "Lemon Grove",
    "San Diego",
    "Check Lemon Grove’s city lodging tax return for hotels and home-sharing",
    "all",
    "coordinate collection and remittance",
  ],
  ["Solana Beach", "San Diego", "Use Solana Beach’s monthly lodging tax filing", "all", "Resident Access"],
  [
    "El Centro",
    "Imperial",
    "Use El Centro’s quarterly city hotel lodging tax return",
    "hotel",
    "not the Imperial County return",
  ],
  [
    "Calexico",
    "Imperial",
    "File Calexico’s quarterly hotel lodging tax return even with no tax",
    "hotel",
    "no tax was due or collected",
  ],
  [
    "Holtville",
    "Imperial",
    "File Holtville’s quarterly city hotel lodging tax return",
    "hotel",
    "remit the full tax",
  ],
  [
    "Salinas",
    "Monterey",
    "Check Salinas’ city lodging tax and shorter reporting periods",
    "hotel",
    "five days",
  ],
  ["Lemoore", "Kings", "Use Lemoore’s quarterly city hotel lodging tax return", "hotel", "Finance Director"],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Southern and Central California cities lodging tax filing coverage", () => {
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
      const operator = scope === "str" ? rental : hotel;
      const item = find(operator, title);
      expect(Boolean(find(hotel, title))).toBe(scope !== "str");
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
