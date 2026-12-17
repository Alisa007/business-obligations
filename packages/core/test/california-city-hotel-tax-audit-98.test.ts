import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Hawaiian Gardens",
    "Los Angeles",
    "Check and file Hawaiian Gardens’s hotel lodging tax return",
    "hotel",
    "immediately when business ceases",
  ],
  [
    "Lomita",
    "Los Angeles",
    "Check and file Lomita’s hotel lodging tax return",
    "hotel",
    "city tax administrator",
  ],
  [
    "Temple City",
    "Los Angeles",
    "Check and file Temple City’s hotel lodging tax return",
    "hotel",
    "rents charged and received",
  ],
  [
    "Monterey Park",
    "Los Angeles",
    "Check and file Monterey Park’s lodging tax return",
    "all",
    "short-term rental packet",
  ],
  [
    "Montebello",
    "Los Angeles",
    "Check and file Montebello’s hotel lodging tax return",
    "hotel",
    "15th of the next month",
  ],
  [
    "San Gabriel",
    "Los Angeles",
    "Check and file San Gabriel’s hotel lodging tax return",
    "hotel",
    "Finance Director",
  ],
  [
    "Rosemead",
    "Los Angeles",
    "Check and file Rosemead’s hotel lodging tax return",
    "hotel",
    "if business ceases",
  ],
  [
    "Commerce",
    "Los Angeles",
    "Check and file Commerce’s hotel lodging tax return",
    "hotel",
    "hotel visitor tax",
  ],
  [
    "El Monte",
    "Los Angeles",
    "Check and file El Monte’s hotel lodging tax return",
    "hotel",
    "each monthly reporting period",
  ],
  [
    "South El Monte",
    "Los Angeles",
    "Check and file South El Monte’s hotel lodging tax return",
    "hotel",
    "not El Monte’s monthly filing",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Los Angeles County municipalities municipal lodging tax coverage", () => {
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
