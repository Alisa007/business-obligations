import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Placerville",
    "El Dorado",
    "Check and file Placerville’s hotel lodging tax return",
    "hotel",
    "unless the city assigns a shorter period",
  ],
  [
    "Grass Valley",
    "Nevada",
    "Confirm and file Grass Valley’s lodging tax return",
    "all",
    "after the calendar year closes",
  ],
  ["Angels Camp", "Calaveras", "Check and file Angels Camp’s lodging tax return", "all", "monthly estimate"],
  ["Jackson", "Amador", "Check and file Jackson’s hotel lodging tax return", "hotel", "last working day"],
  ["Sonora", "Tuolumne", "Confirm and file Sonora’s lodging tax return", "all", "even if no tax is due"],
  ["Eureka", "Humboldt", "Check and file Eureka’s lodging tax return", "all", "not the county return"],
  ["Ukiah", "Mendocino", "Confirm and file Ukiah’s lodging tax return", "all", "first day of the month"],
  [
    "Lakeport",
    "Lake",
    "Check and file Lakeport’s lodging tax return",
    "all",
    "applicable tourism assessment",
  ],
  [
    "Hollister",
    "San Benito",
    "Check and file Hollister’s hotel lodging tax return",
    "hotel",
    "itemize any claimed exemptions",
  ],
  [
    "San Juan Bautista",
    "San Benito",
    "Confirm and file San Juan Bautista’s lodging tax return",
    "all",
    "remit to the city monthly",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Foothill and North Coast municipal lodging tax coverage", () => {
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
