import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-city-hotel-tax-audit-99.test.ts
{
  const cases = [
    [
      "Compton",
      "Los Angeles",
      "Check and file Compton’s hotel lodging tax return",
      "hotel",
      "shorter period",
    ],
    [
      "South Gate",
      "Los Angeles",
      "Check and file South Gate’s hotel lodging tax return",
      "hotel",
      "rents charged and received",
    ],
    [
      "Gardena",
      "Los Angeles",
      "Check and file Gardena’s lodging tax return",
      "all",
      "separate home-sharing form",
    ],
    [
      "Moorpark",
      "Ventura",
      "Check and file Moorpark’s hotel lodging tax return",
      "hotel",
      "Ventura County return",
    ],
    [
      "Cudahy",
      "Los Angeles",
      "Check and file Cudahy’s hotel lodging tax return",
      "hotel",
      "full tax collected",
    ],
    [
      "La Puente",
      "Los Angeles",
      "Check and file La Puente’s hotel lodging tax return",
      "hotel",
      "Finance Department’s city filing process",
    ],
    [
      "West Covina",
      "Los Angeles",
      "Check and file West Covina’s hotel lodging tax return",
      "hotel",
      "receipt by midnight",
    ],
    [
      "Covina",
      "Los Angeles",
      "Check and file Covina’s hotel lodging tax return",
      "hotel",
      "not West Covina’s monthly filing",
    ],
    [
      "Baldwin Park",
      "Los Angeles",
      "Check and file Baldwin Park’s hotel lodging tax return",
      "hotel",
      "full tax when filing",
    ],
    ["Azusa", "Los Angeles", "Check and file Azusa’s hotel lodging tax return", "hotel", "room tax"],
  ] as const;
  const asOf = "2026-12-11";
  const find = (profile: BusinessProfile, title: string) =>
    evaluate(profile, { asOf }).items.find(
      (item) => item.ruleId === "local.seeded-city" && item.title === title,
    );
  describe("Los Angeles and Ventura County municipalities municipal lodging tax coverage", () => {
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
}
