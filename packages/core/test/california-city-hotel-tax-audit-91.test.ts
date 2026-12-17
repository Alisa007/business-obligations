import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Goleta", "Santa Barbara", "Check and file Goleta’s lodging tax return", "all"],
  ["Solvang", "Santa Barbara", "Check and file Solvang’s hotel lodging tax return", "hotel"],
  ["Buellton", "Santa Barbara", "Check and file Buellton’s hotel lodging tax return", "hotel"],
  ["Ojai", "Ventura", "Check and file Ojai’s lodging tax for authorized hotels", "hotel"],
  ["Grover Beach", "San Luis Obispo", "Confirm and file Grover Beach’s lodging tax return", "all"],
  ["Mammoth Lakes", "Mono", "Check and file Mammoth Lakes’ monthly lodging tax return", "all"],
  ["Atascadero", "San Luis Obispo", "Check and file Atascadero’s lodging tax return", "all"],
  ["Guadalupe", "Santa Barbara", "Check and file Guadalupe’s hotel lodging tax return", "hotel"],
  ["Santa Maria", "Santa Barbara", "Check and file Santa Maria’s hotel lodging tax return", "hotel"],
  ["Arroyo Grande", "San Luis Obispo", "Confirm and file Arroyo Grande’s lodging tax return", "all"],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Central Coast and Sierra lodging tax coverage", () => {
  it.each(cases)(
    "routes %s lodging filing to the city and the correct operator",
    (city, county, title, scope) => {
      const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
      const apartment = { ...hotel, naics: "531110" };
      const rental = { ...apartment, activities: ["short-term-rental"] };
      const item = find(hotel, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: "lodging_tax",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(find(apartment, title)).toBeUndefined();
      expect(Boolean(find(rental, title))).toBe(scope === "all");
      expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
      if (county === "Santa Barbara") {
        expect(
          evaluate(hotel, { asOf }).items.some(
            (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
          ),
        ).toBe(false);
      }
      const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
        (e) => e.title === title,
      );
      expect(events).toEqual([]);
      expect(item?.kind).toBe("prompt");
      expect(item?.due).toBeUndefined();
    },
  );
});
