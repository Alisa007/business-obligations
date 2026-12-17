import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Westminster",
    "Orange",
    "Check Westminster’s hotel lodging tax reporting period",
    "hotel",
    "quarterly filing path",
  ],
  [
    "Fountain Valley",
    "Orange",
    "File the Fountain Valley city hotel lodging tax return",
    "hotel",
    "rents charged and received",
  ],
  [
    "Brea",
    "Orange",
    "Confirm Brea’s lodging tax filing cutoff for your lodging type",
    "all",
    "longer period",
  ],
  [
    "Placentia",
    "Orange",
    "Check Placentia’s hotel and short-term rental lodging tax schedules",
    "all",
    "$50,000",
  ],
  [
    "Yorba Linda",
    "Orange",
    "Check Yorba Linda’s city finance return for hotel lodging tax",
    "hotel",
    "finance director",
  ],
  [
    "San Juan Capistrano",
    "Orange",
    "Check San Juan Capistrano’s city hotel lodging tax return",
    "hotel",
    "Orange County return",
  ],
  [
    "Aliso Viejo",
    "Orange",
    "Confirm Aliso Viejo’s quarterly hotel lodging tax cutoff",
    "hotel",
    "last day of that month",
  ],
  [
    "Laguna Niguel",
    "Orange",
    "Confirm Laguna Niguel’s quarterly hotel lodging tax cutoff",
    "hotel",
    "On closure",
  ],
  [
    "Laguna Woods",
    "Orange",
    "Check Laguna Woods’ city hotel lodging tax return and closure filing",
    "hotel",
    "operations stop",
  ],
  ["Rialto", "San Bernardino", "Use Rialto’s quarterly hotel lodging tax form", "hotel", "exemption fields"],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Orange County and Rialto lodging tax filing coverage", () => {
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
