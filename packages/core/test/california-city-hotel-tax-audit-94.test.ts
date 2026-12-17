import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Arcata", "Humboldt", "Check and file Arcata’s lodging tax return", "all", "last business day"],
  [
    "Fortuna",
    "Humboldt",
    "Check and file Fortuna’s hotel lodging tax return",
    "hotel",
    "unless the city assigns",
  ],
  [
    "Trinidad",
    "Humboldt",
    "Check and file Trinidad’s hotel lodging tax return",
    "hotel",
    "tourist occupancy tax",
  ],
  ["Blue Lake", "Humboldt", "Check and file Blue Lake’s hotel lodging tax return", "hotel", "City Clerk"],
  [
    "Rio Dell",
    "Humboldt",
    "Check and file Rio Dell’s hotel lodging tax return",
    "hotel",
    "rents charged and received",
  ],
  [
    "Crescent City",
    "Del Norte",
    "Check and file Crescent City’s lodging tax return",
    "all",
    "no rent was taxable",
  ],
  ["Fort Bragg", "Mendocino", "Check and file Fort Bragg’s lodging tax return", "all", "monthly reporting"],
  [
    "Ferndale",
    "Humboldt",
    "Check and file Ferndale’s hotel lodging tax return",
    "hotel",
    "10th of the month",
  ],
  ["Clearlake", "Lake", "Check and file Clearlake’s lodging tax return", "all", "qualifying postmark"],
  [
    "Cloverdale",
    "Sonoma",
    "Check and file Cloverdale’s hotel lodging tax return",
    "hotel",
    "applicable tourism assessment",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Northern California and Wine Country municipal lodging tax coverage", () => {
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
