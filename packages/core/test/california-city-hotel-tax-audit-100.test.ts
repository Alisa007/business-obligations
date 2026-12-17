import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Calimesa", "Riverside", "Use Calimesa’s city lodging tax form", "hotel", "stops operating"],
  [
    "Colton",
    "San Bernardino",
    "Check Colton’s hotel lodging tax return and rent reporting",
    "hotel",
    "even if you have not received it",
  ],
  [
    "Loma Linda",
    "San Bernardino",
    "File the hotel lodging tax return with Loma Linda’s city treasurer",
    "hotel",
    "city treasurer sets",
  ],
  [
    "Highland",
    "San Bernardino",
    "Check Highland’s hotel lodging tax return and closure filing",
    "hotel",
    "rather than waiting",
  ],
  [
    "Yucaipa",
    "San Bernardino",
    "Check Yucaipa’s lodging tax return when operating or closing",
    "hotel",
    "at least ten days",
  ],
  ["Hemet", "Riverside", "Use Hemet’s city lodging tax filing portal", "all", "balance-only payment"],
  [
    "Perris",
    "Riverside",
    "File Perris’s hotel lodging tax return even when no tax is due",
    "hotel",
    "no tax due",
  ],
  [
    "Lake Elsinore",
    "Riverside",
    "Confirm Lake Elsinore’s lodging tax reporting period before filing",
    "all",
    "instructions describe monthly",
  ],
  [
    "San Jacinto",
    "Riverside",
    "Check San Jacinto’s monthly hotel lodging tax return",
    "hotel",
    "each calendar month",
  ],
  [
    "Chino Hills",
    "San Bernardino",
    "Use the Chino Hills monthly hotel lodging tax return",
    "hotel",
    "rather than using a county or Chino form",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Inland Empire municipal lodging tax filing coverage", () => {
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
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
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
