import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Lindsay", "Tulare", "File Lindsay’s quarterly city hotel lodging tax return", "hotel", "shorter period"],
  [
    "Exeter",
    "Tulare",
    "Check Exeter’s quarterly city hotel lodging tax return",
    "hotel",
    "rents charged and received",
  ],
  [
    "Porterville",
    "Tulare",
    "File Porterville’s quarterly hotel and motel lodging tax return",
    "hotel",
    "city tax administrator",
  ],
  [
    "Dinuba",
    "Tulare",
    "Confirm Dinuba’s city hotel lodging tax filing instructions",
    "hotel",
    "Ordinance 971",
  ],
  ["Wasco", "Kern", "Use Wasco’s quarterly hotel lodging tax report", "hotel", "sold or suspended"],
  [
    "Delano",
    "Kern",
    "Use Delano’s monthly hotel and motel tax return",
    "hotel",
    "downloadable hotel and motel return",
  ],
  ["Taft", "Kern", "File and remit Taft’s quarterly hotel lodging tax", "hotel", "stops operating"],
  [
    "Ridgecrest",
    "Kern",
    "Use Ridgecrest’s monthly lodging tax and tourism assessment return",
    "all",
    "separate tourism district assessment",
  ],
  [
    "Tehachapi",
    "Kern",
    "Check Tehachapi’s lodging tax return for your property type",
    "all",
    "two or more bedrooms",
  ],
  [
    "Atwater",
    "Merced",
    "Use Atwater’s city hotel and motel lodging tax return",
    "hotel",
    "qualifying permanent residents",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Tulare, Kern, and Merced county cities lodging tax filing coverage", () => {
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
