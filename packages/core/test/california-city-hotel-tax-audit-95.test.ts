import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Corte Madera",
    "Marin",
    "Check and file Corte Madera’s lodging tax return",
    "all",
    "monthly reports and payments",
  ],
  [
    "Pinole",
    "Contra Costa",
    "Check and file Pinole’s hotel lodging tax return",
    "hotel",
    "Use the city’s lodging tax return",
  ],
  ["Orinda", "Contra Costa", "Check and file Orinda’s lodging tax return", "all", "separate steps"],
  [
    "Foster City",
    "San Mateo",
    "Check and file Foster City’s hotel lodging tax return",
    "hotel",
    "full amount collected",
  ],
  [
    "Brentwood",
    "Contra Costa",
    "Check and file Brentwood’s hotel lodging tax return",
    "hotel",
    "reporting duties on rental agents",
  ],
  [
    "Alhambra",
    "Los Angeles",
    "Check and file Alhambra’s hotel lodging tax return",
    "all",
    "Finance Director",
  ],
  [
    "Lafayette",
    "Contra Costa",
    "Check and file Lafayette’s hotel lodging tax return",
    "hotel",
    "not an unincorporated county return",
  ],
  [
    "Tulare",
    "Tulare",
    "Check and file Tulare’s hotel lodging tax return",
    "hotel",
    "not the county tax form",
  ],
  [
    "California City",
    "Kern",
    "Check and file California City’s hotel lodging tax return",
    "hotel",
    "rents charged and received",
  ],
  ["Madera", "Madera", "Check and file Madera’s hotel lodging tax return", "hotel", "transient room tax"],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Bay Area and inland California municipal lodging tax coverage", () => {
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
